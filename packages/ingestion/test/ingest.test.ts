import { Ulid } from "@risewise/core";
import { describe, expect, it } from "vitest";
import { memoryBlobStore } from "../src/adapters/blob-stores.js";
import { pdfjsTextExtractor } from "../src/adapters/pdfjs-extractor.js";
import { hashBytes, hasPdfHeader, verifyStoredOriginal } from "../src/bytes.js";
import { classifyPage, ingestPdf, OFFICIAL_CORPUS_BLOCKERS } from "../src/ingest.js";
import type { IngestionDeps, PdfTextExtractor } from "../src/ports.js";
import { buildPdf, cp } from "./synthetic-pdf.js";

const id = (n: number) => Ulid.parse(`01JD${String(n).padStart(22, "0")}`);
const KA = cp(0x0915);
const ANUDATTA = cp(0x0952);
const UDATTA = cp(0x0951);

function deps(overrides: Partial<IngestionDeps> = {}) {
  let next = 100;
  const store = memoryBlobStore();
  const d: IngestionDeps = {
    extractor: pdfjsTextExtractor,
    blobStore: store,
    newId: () => id(next++),
    now: () => "2026-11-30T12:00:00Z",
    extractorAgentId: id(2),
    maxBytes: 1_000_000,
    ...overrides,
  };
  return { deps: d, store };
}

const attestation = {
  statement: "I own this copy and may use it privately.",
  attestedBy: id(1),
  attestedAt: "2026-11-30T11:59:00Z",
};
const privateRequest = (bytes: Uint8Array) => ({
  bytes,
  fileName: "upload.pdf",
  sourceId: id(3),
  context: { corpus: "PRIVATE_RESEARCH" as const, workspaceId: id(4) },
  submittedBy: id(1),
  rightsAttestation: attestation,
});

describe("private PDF ingestion", () => {
  it("keeps the original bytes, identifies them by SHA-256 and records the exact text layer", async () => {
    const bytes = buildPdf([
      {
        lines: [
          [KA, ANUDATTA],
          [KA, UDATTA],
        ],
      },
      {},
    ]);
    const original = bytes.slice();
    const { deps: d, store } = deps();
    const outcome = await ingestPdf(privateRequest(bytes), d);
    if (outcome.result !== "ACQUIRED") throw new Error(outcome.result);

    const sha = hashBytes(original);
    expect(outcome.acquisition.manifest.files).toEqual([
      { path: "upload.pdf", sizeBytes: original.length, sha256: sha, format: "application/pdf" },
    ]);
    expect(outcome.extraction.pdfSha256).toBe(sha);
    expect(outcome.storage).toBe("CREATED");
    expect(await store.get(sha)).toEqual(original);
    expect(await verifyStoredOriginal(store.get, sha)).toEqual({ ok: true });
    expect(bytes).toEqual(original); // the caller's buffer is untouched

    expect(outcome.extraction.pages.map((p) => [p.pageNumber, p.status])).toEqual([
      [1, "TEXT_LAYER"],
      [2, "NO_CONTENT"],
    ]);
    expect(outcome.extraction.pages[0]?.runs.map((r) => r.text)).toEqual([
      KA + ANUDATTA,
      KA + UDATTA,
    ]);
  });

  it("records provenance for acquisition and extraction, including the extractor version", async () => {
    const { deps: d } = deps();
    const outcome = await ingestPdf(privateRequest(buildPdf([{ lines: [[KA]] }])), d);
    if (outcome.result !== "ACQUIRED") throw new Error(outcome.result);
    const [acquire, parse] = outcome.provenance;
    expect(acquire).toMatchObject({
      activity: "acquire",
      entityRef: {
        type: "Acquisition",
        id: outcome.acquisition.id,
        contentHash: outcome.extraction.pdfSha256,
      },
      parameters: {
        sourceId: id(3),
        corpus: "PRIVATE_RESEARCH",
        workspaceId: id(4),
        fileName: "upload.pdf",
      },
    });
    expect(parse).toMatchObject({
      activity: "parse",
      entityRef: { type: "PdfExtraction", id: outcome.extraction.id },
      agent: { agentId: id(2), version: "pdfjs-dist@6.5.438" },
      used: [
        {
          type: "Acquisition",
          id: outcome.acquisition.id,
          contentHash: outcome.extraction.pdfSha256,
        },
      ],
      parameters: { method: "operator-list-glyph-unicode", normalisation: "none", ocr: "none" },
    });
    expect(outcome.extraction.extractor).toEqual({
      name: "pdfjs-dist",
      version: "6.5.438",
      method: "operator-list-glyph-unicode",
    });
  });

  it("establishes nothing beyond acquisition: no verification, rights review, Passages or activation", async () => {
    const { deps: d } = deps();
    const outcome = await ingestPdf(privateRequest(buildPdf([{ lines: [[KA]] }])), d);
    if (outcome.result !== "ACQUIRED") throw new Error(outcome.result);
    expect(outcome.lifecycleState).toBe("ACQUIRED");
    expect(outcome.established).toEqual({
      textVerified: false,
      sourceVerified: false,
      rightsVerified: false,
      activated: false,
    });
    expect(Object.keys(outcome).sort()).toEqual(
      [
        "acquisition",
        "context",
        "established",
        "extraction",
        "lifecycleState",
        "provenance",
        "result",
        "rightsAttestation",
        "storage",
      ].sort(),
    );
  });

  it("never replaces stored bytes: identical uploads are recognised, not rewritten", async () => {
    const { deps: d, store } = deps();
    const bytes = buildPdf([{ lines: [[KA]] }]);
    const first = await ingestPdf(privateRequest(bytes), d);
    const second = await ingestPdf(privateRequest(bytes), d);
    expect(first.result === "ACQUIRED" && first.storage).toBe("CREATED");
    expect(second.result === "ACQUIRED" && second.storage).toBe("ALREADY_PRESENT");
    expect(store.size).toBe(1);
  });

  it("requires the uploader's rights attestation and keeps it as an unverified statement", async () => {
    const { deps: d } = deps();
    const { rightsAttestation: _omitted, ...withoutAttestation } = privateRequest(
      buildPdf([{ lines: [[KA]] }]),
    );
    await expect(ingestPdf(withoutAttestation, d)).rejects.toThrow(/rights attestation/);
    const outcome = await ingestPdf(privateRequest(buildPdf([{ lines: [[KA]] }])), d);
    expect(outcome.result === "ACQUIRED" && outcome.rightsAttestation).toEqual(attestation);
    expect(outcome.result === "ACQUIRED" && outcome.established.rightsVerified).toBe(false);
  });
});

describe("official corpus and context separation", () => {
  it("blocks official-corpus uploads before anything is stored", async () => {
    const { deps: d, store } = deps();
    const outcome = await ingestPdf(
      { ...privateRequest(buildPdf([{ lines: [[KA]] }])), context: { corpus: "OFFICIAL" } },
      d,
    );
    expect(outcome).toEqual({ result: "BLOCKED", blockers: OFFICIAL_CORPUS_BLOCKERS });
    expect(store.size).toBe(0);
  });

  it("records a private upload only in its own workspace context", async () => {
    const { deps: d } = deps();
    const outcome = await ingestPdf(privateRequest(buildPdf([{ lines: [[KA]] }])), d);
    expect(outcome.result === "ACQUIRED" && outcome.context).toEqual({
      corpus: "PRIVATE_RESEARCH",
      workspaceId: id(4),
    });
    expect(outcome.result === "ACQUIRED" && outcome.acquisition.method).toBe("USER_UPLOAD");
  });

  it("rejects an unknown corpus or a private context without a workspace", async () => {
    const { deps: d } = deps();
    const bytes = buildPdf([{ lines: [[KA]] }]);
    await expect(
      ingestPdf({ ...privateRequest(bytes), context: { corpus: "SHARED" } as never }, d),
    ).rejects.toThrow();
    await expect(
      ingestPdf({ ...privateRequest(bytes), context: { corpus: "PRIVATE_RESEARCH" } as never }, d),
    ).rejects.toThrow();
  });
});

describe("rejected and failed inputs", () => {
  it("rejects empty, oversized and non-PDF files without storing them", async () => {
    const { deps: d, store } = deps({ maxBytes: 100 });
    expect(await ingestPdf(privateRequest(new Uint8Array(0)), d)).toMatchObject({
      result: "REJECTED",
      reason: "EMPTY_FILE",
    });
    expect(await ingestPdf(privateRequest(buildPdf([{ lines: [[KA]] }])), d)).toMatchObject({
      result: "REJECTED",
      reason: "TOO_LARGE",
    });
    expect(
      await ingestPdf(privateRequest(new TextEncoder().encode("plain text")), d),
    ).toMatchObject({ result: "REJECTED", reason: "NOT_PDF" });
    expect(store.size).toBe(0);
  });

  it("keeps the bytes of a corrupt PDF and reports PARSE_FAILED without an extraction", async () => {
    const { deps: d, store } = deps();
    const corrupt = new TextEncoder().encode("%PDF-1.7\nnot a real PDF body\n");
    const outcome = await ingestPdf(privateRequest(corrupt), d);
    expect(outcome).toMatchObject({
      result: "PARSE_FAILED",
      lifecycleState: "PARSE_FAILED",
      reason: "INVALID_PDF",
    });
    expect("extraction" in outcome).toBe(false);
    expect(await store.get(hashBytes(corrupt))).toEqual(corrupt);
  });

  it("reports a PDF with no pages as PARSE_FAILED", async () => {
    const { deps: d } = deps();
    expect(await ingestPdf(privateRequest(buildPdf([])), d)).toMatchObject({
      result: "PARSE_FAILED",
      reason: "NO_PAGES",
    });
  });

  it("turns an extractor crash into an explicit EXTRACTOR_ERROR", async () => {
    const crashing: PdfTextExtractor = {
      name: "x",
      version: "1",
      method: "m",
      extract: async () => Promise.reject(new Error("boom")),
    };
    const { deps: d } = deps({ extractor: crashing });
    expect(await ingestPdf(privateRequest(buildPdf([{ lines: [[KA]] }])), d)).toMatchObject({
      result: "PARSE_FAILED",
      reason: "EXTRACTOR_ERROR",
      message: "boom",
    });
  });

  it("passes through an ENCRYPTED report from the extractor", async () => {
    const encrypted: PdfTextExtractor = {
      name: "x",
      version: "1",
      method: "m",
      extract: async () => ({ ok: false, code: "ENCRYPTED", message: "password required" }),
    };
    const { deps: d } = deps({ extractor: encrypted });
    expect(await ingestPdf(privateRequest(buildPdf([{ lines: [[KA]] }])), d)).toMatchObject({
      result: "PARSE_FAILED",
      reason: "ENCRYPTED",
    });
  });
});

describe("page classification", () => {
  const run = (
    text: string,
    extra: Partial<{ invisible: boolean; unmappedGlyphCount: number }> = {},
  ) => ({
    text,
    positioning: [],
    invisible: false,
    unmappedGlyphCount: 0,
    ...extra,
  });

  it("classifies text, empty, image-only and failed pages", () => {
    expect(classifyPage({ pageNumber: 1, ok: true, runs: [run(KA)], imageCount: 0 }).status).toBe(
      "TEXT_LAYER",
    );
    expect(classifyPage({ pageNumber: 1, ok: true, runs: [], imageCount: 0 }).status).toBe(
      "NO_CONTENT",
    );
    expect(classifyPage({ pageNumber: 1, ok: true, runs: [run("")], imageCount: 2 }).status).toBe(
      "IMAGE_ONLY",
    );
    expect(classifyPage({ pageNumber: 1, ok: false, message: "bad page" })).toMatchObject({
      status: "FAILED",
      error: "bad page",
    });
  });

  it("quarantines a page whose text contains an unpaired surrogate, without repairing it", () => {
    const page = classifyPage({
      pageNumber: 3,
      ok: true,
      runs: [run(KA), run(String.fromCharCode(0xd800))],
      imageCount: 0,
    });
    expect(page).toMatchObject({ pageNumber: 3, status: "QUARANTINED", runs: [] });
  });

  it("raises warnings for unmapped glyphs, invisible text, U+FFFD and images under text", () => {
    const page = classifyPage({
      pageNumber: 1,
      ok: true,
      runs: [run(KA, { unmappedGlyphCount: 1 }), run(KA, { invisible: true }), run(cp(0xfffd))],
      imageCount: 1,
    });
    expect(page.warnings).toEqual([
      "UNMAPPED_GLYPHS",
      "INVISIBLE_TEXT",
      "REPLACEMENT_CHARACTER",
      "IMAGES_WITH_TEXT",
    ]);
  });

  it("hashes each run exactly as extracted", () => {
    const page = classifyPage({
      pageNumber: 1,
      ok: true,
      runs: [run(cp(0x65, 0x0301))],
      imageCount: 0,
    });
    expect(page.runs[0]?.textHash).not.toBe(
      classifyPage({ pageNumber: 1, ok: true, runs: [run(cp(0xe9))], imageCount: 0 }).runs[0]
        ?.textHash,
    );
  });
});

describe("byte-level helpers", () => {
  it("finds a PDF header within the first 1024 bytes only", () => {
    const header = new TextEncoder().encode("%PDF-1.7");
    expect(hasPdfHeader(header)).toBe(true);
    const late = new Uint8Array(1100);
    late.set(header, 1050);
    expect(hasPdfHeader(late)).toBe(false);
    const early = new Uint8Array(1100);
    early.set(header, 500);
    expect(hasPdfHeader(early)).toBe(true);
  });

  it("detects stored bytes that no longer match their hash", async () => {
    const bytes = buildPdf([{ lines: [[KA]] }]);
    const tampered = bytes.slice();
    const i = tampered.length - 2;
    tampered[i] = (tampered[i] ?? 0) ^ 0xff;
    expect(await verifyStoredOriginal(async () => tampered, hashBytes(bytes))).toEqual({
      ok: false,
      reason: "stored bytes no longer match their SHA-256",
    });
    expect(await verifyStoredOriginal(async () => undefined, hashBytes(bytes))).toEqual({
      ok: false,
      reason: "original bytes are not held",
    });
  });
});
