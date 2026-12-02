import { readFile, stat } from "node:fs/promises";
import { basename } from "node:path";
import { type GraphemeRuntime, intlGraphemeRuntime, type Ulid } from "@risewise/core";
import {
  type IngestionOutcome,
  ingestPdf,
  memoryBlobStore,
  pdfjsTextExtractor,
  type RightsAttestation,
} from "@risewise/ingestion";
import {
  memoryPassageIndex,
  type Occurrence,
  type PdfPageSnapshot,
  type SearchMatch,
  type SearchResponse,
  searchPassages,
  segmentPdfByPage,
} from "@risewise/passages";
import {
  type AnchorReference,
  accept,
  addQuestion,
  assignClaimRole,
  assignKind,
  buildWhyTrace,
  type ClaimRole,
  createAnchorReference,
  createEvidenceRelationship,
  createInquiry,
  createProposition,
  type EvidenceRelationship,
  executeReasoningRun,
  type Inquiry,
  type KindAssignment,
  memoryTarkaStore,
  type Origin,
  type Proposition,
  type Question,
  type QuestionVersion,
  type ReasoningRun,
  type RecordRef,
  type TarkaDeps,
  type WhyTrace,
} from "@risewise/tarka-core";
import {
  type AnchoredOccurrence,
  evidenceAnchorFromSearchMatch,
  memoryAcquisitionRecords,
  passageIndexSourceReader,
} from "@risewise/workbench";
import type { IdClock } from "./ids.js";

/*
 * M7 local research workflow (DR-096). Pure composition of the production
 * packages: M2 ingestion, M3 passages and search, M5 workbench wiring and
 * Tarka (M4B, M6.1). It adds no domain rule. Every user decision — the rights
 * attestation, the question, the search text, the occurrence, the EVIDENCE
 * kind acceptance and the target proposition — is an explicit step input and
 * is never inferred. Everything is held in memory for one session; nothing
 * is sent anywhere.
 */

export type DemoErrorCode =
  | "OUT_OF_ORDER"
  | "INVALID_MAX_BYTES"
  | "RIGHTS_ATTESTATION_REQUIRED"
  | "QUESTION_REQUIRED"
  | "TARGET_REQUIRED"
  | "INVALID_OCCURRENCE";

/** A demonstrator refusal. Nothing was recorded by the refused step. */
export class DemoError extends Error {
  readonly code: DemoErrorCode;
  constructor(code: DemoErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = "DemoError";
  }
}

export interface WorkflowDeps extends IdClock {
  /** DR-095: production passes `intlGraphemeRuntime()`; tests may inject another runtime. */
  readonly grapheme?: GraphemeRuntime;
}

/** Validates the explicit, required maximum PDF size (no default exists: DR-082, DR-096). */
export function parseMaxBytes(value: string | number): number {
  const text = String(value);
  const n = /^[1-9][0-9]*$/.test(text) ? Number(text) : Number.NaN;
  if (!Number.isSafeInteger(n)) {
    throw new DemoError(
      "INVALID_MAX_BYTES",
      "--max-bytes must be a positive whole number of bytes (there is no default)",
    );
  }
  return n;
}

/** Reading the local file failed before ingestion. Nothing was recorded. */
export type FileProblem = {
  readonly result: "FILE_ERROR";
  readonly reason: "FILE_NOT_FOUND" | "NOT_A_FILE" | "READ_FAILED";
  readonly path: string;
  readonly message: string;
};

type Recorded = Extract<IngestionOutcome, { result: "ACQUIRED" | "PARSE_FAILED" }>;

/**
 * Reads a local file as bytes for ingestion. A file larger than `maxBytes` is
 * refused from its size alone, with ingestion's own TOO_LARGE outcome, so it is
 * never read into memory.
 */
export async function readLocalPdf(
  path: string,
  maxBytes: number,
): Promise<
  | FileProblem
  | Extract<IngestionOutcome, { result: "REJECTED" }>
  | { result: "READ"; bytes: Uint8Array; fileName: string }
> {
  let size: number;
  try {
    const info = await stat(path);
    if (!info.isFile()) {
      return { result: "FILE_ERROR", reason: "NOT_A_FILE", path, message: "not a regular file" };
    }
    size = info.size;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    return code === "ENOENT" || code === "ENOTDIR"
      ? { result: "FILE_ERROR", reason: "FILE_NOT_FOUND", path, message: "no such file" }
      : { result: "FILE_ERROR", reason: "READ_FAILED", path, message: String(code ?? error) };
  }
  if (size > maxBytes) {
    return {
      result: "REJECTED",
      reason: "TOO_LARGE",
      message: `the file exceeds ${maxBytes} bytes`,
    };
  }
  try {
    return {
      result: "READ",
      bytes: new Uint8Array(await readFile(path)),
      fileName: basename(path),
    };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    return { result: "FILE_ERROR", reason: "READ_FAILED", path, message: String(code ?? error) };
  }
}

/** One selectable occurrence, numbered from 1 across all matches in source order. */
export interface OccurrenceChoice {
  readonly number: number;
  readonly matchIndex: number;
  readonly occurrenceIndex: number;
  readonly match: SearchMatch;
  readonly occurrence: Occurrence;
}

export function occurrenceChoices(response: SearchResponse): OccurrenceChoice[] {
  if (response.outcome !== "MATCHES") return [];
  const choices: OccurrenceChoice[] = [];
  response.matches.forEach((match, matchIndex) => {
    match.occurrences.forEach((occurrence, occurrenceIndex) => {
      choices.push({ number: choices.length + 1, matchIndex, occurrenceIndex, match, occurrence });
    });
  });
  return choices;
}

export interface SessionIdentities {
  readonly workspaceId: Ulid;
  /** The single local user (unauthenticated, PR-192); the rights attester and principal. */
  readonly userId: Ulid;
  /** No Source registry exists: the demonstrator mints the Source identity for the upload. */
  readonly sourceId: Ulid;
  readonly extractorAgentId: Ulid;
  readonly segmenterAgentId: Ulid;
}

export interface IngestedSource {
  readonly path: string;
  readonly outcome: Recorded & { result: "ACQUIRED" };
  readonly snapshot: PdfPageSnapshot;
}

export interface SelectedEvidence {
  readonly choice: OccurrenceChoice;
  readonly anchored: AnchoredOccurrence;
  readonly sourceProposition: Proposition;
  readonly anchorReference: AnchorReference;
  readonly kindAssignment: KindAssignment;
}

export interface EvidenceKindDecision {
  /** The user's explicit decision. `false` records nothing: no acceptance exists. */
  readonly accepted: boolean;
  readonly acceptanceId?: Ulid;
}

export interface ClaimRecords {
  readonly targetProposition: Proposition;
  readonly claimRole: ClaimRole;
  readonly relationship: EvidenceRelationship;
}

export interface RunResult {
  readonly run: ReasoningRun;
  readonly trace: WhyTrace;
  readonly inputs: readonly RecordRef[];
}

export interface DemoSession {
  readonly ids: SessionIdentities;
  readonly principal: Origin & { actorType: "USER" };
  readonly tarka: TarkaDeps;
  /** Step 1: the user's own rights statement (DR-028). Required before ingestion. */
  attestRights(statement: string): RightsAttestation;
  /** Step 2: the research question, recorded as an Inquiry with its first Question version. */
  ask(question: string): { inquiry: Inquiry; question: Question; version: QuestionVersion };
  /** Step 3: read, ingest, segment and index a local PDF in this session's private workspace. */
  ingest(
    path: string,
    maxBytes: number,
  ): Promise<FileProblem | IngestionOutcome | (IngestedSource & { result: "INDEXED" })>;
  /** Step 4: exact search; nothing is normalised. */
  search(query: string): { response: SearchResponse; choices: OccurrenceChoice[] };
  /** Step 5: anchor the chosen occurrence verbatim and propose the EVIDENCE kind for its quotation. */
  select(choiceNumber: number): SelectedEvidence;
  /** Step 6: the user's explicit decision on accepting the EVIDENCE KindAssignment (DR-077, DR-086). */
  decideEvidenceKind(accepted: boolean): EvidenceKindDecision;
  /** Step 7: the separate target proposition, its claim role and the (inactive) SUPPORTS relationship. */
  claim(targetText: string): ClaimRecords;
  /** Step 8: execute the reasoning run and build its WhyTrace. */
  run(): RunResult;
}

/** Shared stores, so tests can place two sessions' workspaces side by side. */
export interface SharedStores {
  readonly index: ReturnType<typeof memoryPassageIndex>;
  readonly acquisitions: ReturnType<typeof memoryAcquisitionRecords>;
  readonly tarkaStore: ReturnType<typeof memoryTarkaStore>;
}

export function memoryStores(): SharedStores {
  return {
    index: memoryPassageIndex(),
    acquisitions: memoryAcquisitionRecords(),
    tarkaStore: memoryTarkaStore(),
  };
}

const nonBlank = (text: string) => text.trim().length > 0;

/** Creates a private research workspace session (DR-024, DR-028). In memory only. */
export function createSession(
  deps: WorkflowDeps,
  stores: SharedStores = memoryStores(),
): DemoSession {
  const { newId, now } = deps;
  const ids: SessionIdentities = {
    workspaceId: newId(),
    userId: newId(),
    sourceId: newId(),
    extractorAgentId: newId(),
    segmenterAgentId: newId(),
  };
  const principal = { actorType: "USER" as const, agentId: ids.userId };
  const tarka: TarkaDeps = {
    store: stores.tarkaStore,
    newId,
    now,
    grapheme: deps.grapheme ?? intlGraphemeRuntime(),
  };
  const reader = passageIndexSourceReader(stores.index, stores.acquisitions);

  let attestation: RightsAttestation | undefined;
  let asked: ReturnType<DemoSession["ask"]> | undefined;
  let ingested: IngestedSource | undefined;
  let lastSearch: OccurrenceChoice[] | undefined;
  let selected: SelectedEvidence | undefined;
  let decision: EvidenceKindDecision | undefined;
  let claimed: ClaimRecords | undefined;

  const outOfOrder = (message: string) => new DemoError("OUT_OF_ORDER", message);

  return {
    ids,
    principal,
    tarka,
    attestRights(statement) {
      if (attestation !== undefined) throw outOfOrder("the rights attestation is already recorded");
      if (!nonBlank(statement)) {
        throw new DemoError(
          "RIGHTS_ATTESTATION_REQUIRED",
          "a rights attestation statement is required for a private upload (DR-028)",
        );
      }
      // Recorded exactly as the user gave it.
      attestation = { statement, attestedBy: ids.userId, attestedAt: now() };
      return attestation;
    },
    ask(question) {
      if (asked !== undefined) throw outOfOrder("the research question is already recorded");
      if (!nonBlank(question))
        throw new DemoError("QUESTION_REQUIRED", "a research question is required");
      const inquiry = createInquiry(tarka, {
        workspaceId: ids.workspaceId,
        objective: question,
        origin: principal,
      });
      const { question: q, version } = addQuestion(tarka, {
        inquiryId: inquiry.id,
        text: question,
        origin: principal,
      });
      asked = { inquiry, question: q, version };
      return asked;
    },
    async ingest(path, maxBytes) {
      if (attestation === undefined) {
        throw new DemoError(
          "RIGHTS_ATTESTATION_REQUIRED",
          "record the rights attestation before ingesting a private upload (DR-028)",
        );
      }
      if (ingested !== undefined) throw outOfOrder("this session already holds a PDF");
      const limit = parseMaxBytes(maxBytes);
      const file = await readLocalPdf(path, limit);
      if (file.result !== "READ") return file;
      const outcome = await ingestPdf(
        {
          bytes: file.bytes,
          fileName: file.fileName,
          sourceId: ids.sourceId,
          context: { corpus: "PRIVATE_RESEARCH", workspaceId: ids.workspaceId },
          submittedBy: ids.userId,
          rightsAttestation: attestation,
        },
        {
          extractor: pdfjsTextExtractor,
          blobStore: memoryBlobStore(),
          newId,
          now,
          extractorAgentId: ids.extractorAgentId,
          maxBytes: limit,
        },
      );
      if (outcome.result !== "ACQUIRED") return outcome;
      const snapshot = segmentPdfByPage(outcome, ids.sourceId, {
        newId,
        now,
        segmenterAgentId: ids.segmenterAgentId,
      });
      stores.index.add(snapshot);
      stores.acquisitions.register(outcome);
      ingested = { path, outcome, snapshot };
      return { result: "INDEXED", ...ingested };
    },
    search(query) {
      if (ingested === undefined) throw outOfOrder("ingest a PDF before searching");
      if (selected !== undefined) throw outOfOrder("an occurrence is already selected");
      const response = searchPassages(stores.index, ids.workspaceId, query);
      lastSearch = occurrenceChoices(response);
      return { response, choices: lastSearch };
    },
    select(choiceNumber) {
      if (asked === undefined) throw outOfOrder("record the research question first");
      if (lastSearch === undefined) throw outOfOrder("search before selecting an occurrence");
      if (selected !== undefined) throw outOfOrder("an occurrence is already selected");
      const choice = Number.isInteger(choiceNumber) ? lastSearch[choiceNumber - 1] : undefined;
      if (choice === undefined) {
        throw new DemoError(
          "INVALID_OCCURRENCE",
          lastSearch.length === 0
            ? "the last search found no occurrence to select"
            : `choose an occurrence from 1 to ${lastSearch.length}`,
        );
      }
      const anchored = evidenceAnchorFromSearchMatch(stores.index, {
        workspaceId: ids.workspaceId,
        match: choice.match,
        occurrence: choice.occurrenceIndex,
      });
      const sourceProposition = createProposition(tarka, {
        workspaceId: ids.workspaceId,
        text: anchored.quotedText,
        origin: principal,
      });
      const anchorReference = createAnchorReference(tarka, reader, {
        propositionId: sourceProposition.id,
        anchor: anchored.anchor,
        mode: anchored.mode,
        origin: principal,
      });
      // Recording a kind does not accept it (ADR-0036 §2.4, ADR-0037).
      const kindAssignment = assignKind(tarka, {
        propositionId: sourceProposition.id,
        inquiryId: asked.inquiry.id,
        kind: "EVIDENCE",
        origin: principal,
      });
      selected = { choice, anchored, sourceProposition, anchorReference, kindAssignment };
      return selected;
    },
    decideEvidenceKind(accepted) {
      if (asked === undefined || selected === undefined) {
        throw outOfOrder("select an occurrence before deciding on its EVIDENCE kind");
      }
      if (decision !== undefined) throw outOfOrder("the EVIDENCE kind decision is already made");
      if (accepted !== true) {
        decision = { accepted: false };
        return decision;
      }
      const acceptance = accept(tarka, {
        inquiryId: asked.inquiry.id,
        questionId: asked.question.id,
        questionVersionId: asked.version.id,
        use: "KIND_ASSIGNMENT",
        target: { type: "KindAssignment", id: selected.kindAssignment.id },
        principal,
      });
      decision = { accepted: true, acceptanceId: acceptance.id };
      return decision;
    },
    claim(targetText) {
      if (asked === undefined || selected === undefined || decision === undefined) {
        throw outOfOrder("decide on the EVIDENCE kind before recording the target proposition");
      }
      if (claimed !== undefined) throw outOfOrder("the target proposition is already recorded");
      if (!nonBlank(targetText)) {
        throw new DemoError("TARGET_REQUIRED", "a target proposition is required");
      }
      const targetProposition = createProposition(tarka, {
        workspaceId: ids.workspaceId,
        text: targetText,
        origin: principal,
      });
      const claimRole = assignClaimRole(tarka, {
        inquiryId: asked.inquiry.id,
        propositionId: targetProposition.id,
        origin: principal,
      });
      // Recorded only: EVIDENCE_RELATIONSHIP acceptance is not enabled, so it stays inactive (DR-086, DR-090).
      const relationship = createEvidenceRelationship(tarka, {
        sourcePropositionId: selected.sourceProposition.id,
        targetPropositionId: targetProposition.id,
        polarity: "SUPPORTS",
        origin: principal,
      });
      claimed = { targetProposition, claimRole, relationship };
      return claimed;
    },
    run() {
      if (asked === undefined || selected === undefined || claimed === undefined) {
        throw outOfOrder("record the target proposition before running");
      }
      const inputs: RecordRef[] = [
        { type: "ClaimRole", id: claimed.claimRole.id },
        { type: "KindAssignment", id: selected.kindAssignment.id },
        { type: "AnchorReference", id: selected.anchorReference.id },
        { type: "EvidenceRelationship", id: claimed.relationship.id },
      ];
      const run = executeReasoningRun(tarka, reader, {
        inquiryId: asked.inquiry.id,
        questionId: asked.question.id,
        questionVersionId: asked.version.id,
        answerPropositionId: claimed.targetProposition.id,
        inputs,
        principal,
      });
      const trace = buildWhyTrace(tarka, { workspaceId: ids.workspaceId, runId: run.id });
      return { run, trace, inputs };
    },
  };
}

/** Every explicit decision the workflow needs, supplied up front (non-interactive use). */
export interface WorkflowInput {
  readonly pdfPath: string;
  readonly maxBytes: number;
  readonly rightsStatement: string;
  readonly question: string;
  readonly query: string;
  readonly occurrence: number;
  readonly acceptEvidenceKind: boolean;
  readonly target: string;
}

export type WorkflowResult =
  | { readonly stage: "FILE"; readonly problem: FileProblem }
  | {
      readonly stage: "INGESTION";
      readonly outcome: Exclude<IngestionOutcome, { result: "ACQUIRED" }>;
    }
  | {
      readonly stage: "SEARCH";
      readonly source: IngestedSource;
      readonly response: SearchResponse;
    }
  | {
      readonly stage: "COMPLETE";
      readonly session: DemoSession;
      readonly source: IngestedSource;
      readonly search: SearchResponse;
      readonly selected: SelectedEvidence;
      readonly decision: EvidenceKindDecision;
      readonly claim: ClaimRecords;
      readonly result: RunResult;
    };

/**
 * Runs the whole workflow from explicit inputs. Stops at the first step whose
 * outcome leaves nothing to continue with (file problem, rejected or failed
 * ingestion, invalid query or no match); an invalid occurrence number throws
 * `DemoError("INVALID_OCCURRENCE")`.
 */
export async function runWorkflow(
  input: WorkflowInput,
  deps: WorkflowDeps,
  stores?: SharedStores,
): Promise<WorkflowResult> {
  const session = createSession(deps, stores);
  session.attestRights(input.rightsStatement);
  session.ask(input.question);
  const ingested = await session.ingest(input.pdfPath, input.maxBytes);
  if (ingested.result === "FILE_ERROR") return { stage: "FILE", problem: ingested };
  if (ingested.result !== "INDEXED") {
    if (ingested.result === "ACQUIRED") throw new Error("unreachable: acquired PDFs are indexed");
    return { stage: "INGESTION", outcome: ingested };
  }
  const source: IngestedSource = {
    path: ingested.path,
    outcome: ingested.outcome,
    snapshot: ingested.snapshot,
  };
  const { response } = session.search(input.query);
  if (response.outcome !== "MATCHES") return { stage: "SEARCH", source, response };
  const selected = session.select(input.occurrence);
  const decision = session.decideEvidenceKind(input.acceptEvidenceKind);
  const claim = session.claim(input.target);
  const result = session.run();
  return {
    stage: "COMPLETE",
    session,
    source,
    search: response,
    selected,
    decision,
    claim,
    result,
  };
}
