import { codePointLength } from "@risewise/core";
import type { SearchResponse } from "@risewise/passages";
import type { WhyTrace } from "@risewise/tarka-core";
import type { FileProblem, OccurrenceChoice, WorkflowResult } from "./workflow.js";

/*
 * Terminal rendering for the M7 demonstrator. Every value shown is copied from
 * a governed record, an ingestion or search outcome, or the run's WhyTrace;
 * condition reasons and limitations are quoted as recorded. Text is shown as a
 * JSON string (control characters escaped, nothing else changed) so that the
 * exact code points stay visible; nothing is normalised. The fixed legend
 * lines restate what the trace's own fields declare (for example
 * `establishes: GROUNDING_CLASSIFICATION_ONLY`).
 */

const q = (text: string) => JSON.stringify(text);

export function renderFileProblem(problem: FileProblem): string {
  return `File problem (${problem.reason}): ${q(problem.path)}: ${problem.message}. Nothing was recorded.`;
}

export function renderChoices(choices: readonly OccurrenceChoice[]): string[] {
  return choices.map((c) => {
    const o = c.occurrence;
    const marks = [
      o.startsWithCombiningMark ? "starts with a combining mark" : undefined,
      o.followedByCombiningMark ? "followed by a combining mark" : undefined,
    ].filter((m) => m !== undefined);
    return `  [${c.number}] PDF page ${c.match.pdfPageIndex}, code points ${o.start}–${o.end}${
      marks.length > 0 ? ` (disclosure: ${marks.join("; ")})` : ""
    }`;
  });
}

export function renderSearch(
  response: SearchResponse,
  choices: readonly OccurrenceChoice[],
): string[] {
  if (response.outcome === "INVALID_QUERY") return [`Search: INVALID_QUERY — ${response.message}`];
  const lines = [
    `Search ${q(response.query)}: ${response.outcome} (exact code points; nothing normalised; ${response.ordering}, not relevance)`,
  ];
  if (response.outcome === "MATCHES") {
    lines.push(`  ${choices.length} occurrence(s) in ${response.matches.length} passage(s):`);
    lines.push(...renderChoices(choices));
  }
  for (const n of response.notSearched) {
    lines.push(
      `  not searched: PDF page ${n.pdfPageIndex} (${n.reason}; extraction ${n.extractionStatus}${
        n.extractionWarnings.length > 0 ? `; ${n.extractionWarnings.join(", ")}` : ""
      })`,
    );
  }
  return lines;
}

function renderConditions(
  label: string,
  conditions: WhyTrace["grounding"][number]["directSourceBases"][number]["conditions"],
): string[] {
  return conditions.map((c) => `        ${label} ${c.outcome} ${c.condition}: ${c.reason}`);
}

/** The report for a completed workflow. */
export function renderReport(result: Extract<WorkflowResult, { stage: "COMPLETE" }>): string {
  const { source, selected, decision, claim, result: runResult, session } = result;
  const trace = runResult.trace;
  const acquired = source.outcome;
  const file = acquired.acquisition.manifest.files[0];
  const textOf = new Map<string, string>([
    [selected.sourceProposition.id, selected.sourceProposition.text],
    [claim.targetProposition.id, claim.targetProposition.text],
  ]);
  const label = (id: string) => `${q(textOf.get(id) ?? id)}`;
  const lines: string[] = [];
  const add = (...l: string[]) => lines.push(...l);

  add(
    "RiseWise local research demonstrator — report",
    "(development demonstrator; in memory only; no network, model or external service was used)",
    "",
    `Workspace (private research, DR-028): ${session.ids.workspaceId}`,
    `Rights: your attestation ${q(acquired.rightsAttestation?.statement ?? "")}`,
    `  licence ${selected.choice.match.rights.licence}; ${selected.choice.match.rights.accessInWorkspace}; shared or public use ${selected.choice.match.rights.sharedOrPublicUse}`,
    "",
    "Source PDF",
    `  file: ${q(source.path)}`,
    `  SHA-256: ${file?.sha256 ?? "NOT_RECORDED"}  (${file?.sizeBytes ?? "?"} bytes)`,
    `  acquisition: ${acquired.acquisition.id}; extraction: ${acquired.extraction.extractor.name}@${acquired.extraction.extractor.version} (${acquired.extraction.extractor.method}); no OCR; no normalisation`,
    `  pages: ${source.snapshot.pages.length}; represented as passages: ${source.snapshot.passages.length}`,
    `  established: text verified ${acquired.established.textVerified}; source verified ${acquired.established.sourceVerified}; rights verified ${acquired.established.rightsVerified}; activated ${acquired.established.activated}`,
    "",
    ...renderSearch(result.search, [selected.choice]).slice(0, 1),
    `Selected occurrence [${selected.choice.number}]: PDF page ${selected.choice.match.pdfPageIndex}, code points ${selected.choice.occurrence.start}–${selected.choice.occurrence.end} (${codePointLength(selected.anchored.quotedText)} code points)`,
    `  quoted text (verbatim): ${q(selected.anchored.quotedText)}`,
    `  EvidenceAnchor at selection: ${selected.anchored.check.status}`,
    `  EVIDENCE kind proposed: KindAssignment ${selected.kindAssignment.id}`,
    decision.accepted
      ? `  EVIDENCE kind acceptance: ACCEPTED by you (acceptance ${decision.acceptanceId})`
      : "  EVIDENCE kind acceptance: DECLINED by you — no acceptance was recorded",
    `Target proposition: ${q(claim.targetProposition.text)}`,
    `  SUPPORTS relationship ${claim.relationship.id} recorded (a proposal; see its activation below)`,
    "",
    `Reasoning run ${trace.run.runId} (${trace.run.mode}; principal ${trace.run.principal.agentId}, authenticated: ${trace.run.principalAuthenticated})`,
    `  Conclusion: ${label(trace.conclusion.propositionId)} — ${trace.conclusion.status}`,
    `    ${trace.conclusion.statusReason}`,
    "  Grounding (classification only — not truth, relevance, sufficiency, correctness or status):",
  );
  for (const g of trace.grounding) {
    add(
      `    ${label(g.propositionId)}${g.candidateConclusion ? " [candidate conclusion]" : ""}: ${g.classification}`,
    );
    for (const b of [...g.directSourceBases, ...g.derivationBases]) {
      add(`      basis ${b.basisType} (${b.record.type} ${b.record.id}): ${b.eligibility}`);
      add(...renderConditions("-", b.conditions));
    }
    if (g.directSourceBases.length + g.derivationBases.length === 0) add("      no basis recorded");
  }

  add("  Inputs:");
  add(`    active: ${trace.inputs.active.map((r) => r.type).join(", ") || "none"}`);
  const dispositions = [
    ...trace.inputs.awaitingAcceptance,
    ...trace.inputs.acceptanceNotAvailable,
    ...trace.inputs.rejectedOrWithdrawn,
  ];
  for (const d of dispositions) {
    add(`    inactive: ${d.record.type} ${d.record.id} (${d.inactiveReason})`);
  }

  add("  Anchor checks and provenance:");
  const segmentation = trace.run.segmentation;
  if (segmentation !== undefined) {
    const v = (r: { status: string; value?: string }) =>
      r.status === "REPORTED" ? (r.value ?? "") : r.status;
    add(
      `    grapheme environment: ${segmentation.environment} (self-test ${segmentation.selfTest}; ${segmentation.standard} revision ${segmentation.standardRevision}; observed Node ${segmentation.observed.nodeVersion}, ICU ${v(segmentation.observed.icuVersion)}, Unicode ${v(segmentation.observed.unicodeVersion)}; pinned Node ${segmentation.pinned.nodeVersion}, ICU ${segmentation.pinned.icuVersion}, Unicode ${segmentation.pinned.unicodeVersion})`,
    );
  }
  for (const p of trace.provenance) {
    for (const a of p.anchors) {
      add(`    ${label(p.propositionId)} — AnchorReference ${a.anchorReferenceId} (${a.mode})`);
      for (const s of a.segments) {
        add(
          `      passage ${s.passageId}, span ${s.span.start}–${s.span.end}; quotedTextHash ${s.quotedTextHash}; passage contentHash ${s.passageContentHash}`,
        );
      }
      if (a.acquisition !== "NOT_RECORDED") {
        const files =
          a.acquisition.files === "UNAVAILABLE_AT_RUN"
            ? "UNAVAILABLE_AT_RUN"
            : a.acquisition.files.map((f) => `${q(f.path)} ${f.sha256}`).join("; ");
        add(`      acquisition ${a.acquisition.acquisitionId}: ${files}`);
      } else {
        add("      acquisition: NOT_RECORDED");
      }
      for (const c of a.checks) {
        const extra = [
          c.graphemeReason,
          ...(c.graphemeSegments ?? []).map((s) => `start ${s.start}, end ${s.end}`),
          c.reason,
        ].filter((x) => x !== undefined);
        add(
          `      check ${c.concern}: ${c.outcome}${extra.length > 0 ? ` — ${extra.join("; ")}` : ""}`,
        );
      }
    }
  }

  add("  Uncertainty:");
  add(
    `    checks: ${trace.uncertainty.failedChecks.length} failed, ${trace.uncertainty.pendingChecks.length} pending, ${trace.uncertainty.unevaluatedChecks.length} not evaluated`,
  );
  for (const u of trace.uncertainty.pendingConditions) {
    add(`    pending: ${u.record.type} ${u.condition.condition}: ${u.condition.reason}`);
  }
  for (const u of trace.uncertainty.unevaluatedConditions) {
    add(`    not evaluated: ${u.record.type} ${u.condition.condition}: ${u.condition.reason}`);
  }
  add("  Recorded limitations:");
  for (const l of trace.uncertainty.recordedLimitations) add(`    - ${l}`);
  return lines.join("\n");
}
