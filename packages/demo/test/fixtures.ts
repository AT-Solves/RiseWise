import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll } from "vitest";
import { buildPdf, cp, type SyntheticPage } from "../../ingestion/test/synthetic-pdf.js";
import { deterministicIdClock } from "../src/ids.js";
import type { WorkflowDeps, WorkflowInput } from "../src/workflow.js";

export { buildPdf, cp };

/*
 * Test support for the M7 demonstrator. PDFs are synthetic (no real source
 * text), written to a temporary directory and read back from the filesystem
 * exactly as a user's file would be.
 */

const dir = mkdtempSync(join(tmpdir(), "risewise-demo-test-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
let files = 0;

/** Writes bytes to a new temporary file and returns its absolute path. */
export function tempFile(bytes: Uint8Array | string, name = `file-${++files}.pdf`): string {
  const path = join(dir, `${++files}-${name}`);
  writeFileSync(path, bytes);
  return path;
}

export const tempDir = () => dir;

export function pdfFile(pages: readonly SyntheticPage[], name?: string): string {
  return tempFile(buildPdf(pages), name);
}

/** Each word is one glyph unit, so a sentence stays within the one-byte synthetic font. */
export const words = (sentence: string): string[] => sentence.split(/(?<= )/);

export const SENTENCE = "The record states that the treaty was ratified in 1648.";
export const REPEATED =
  "The treaty was ratified in 1648; a copy says the treaty was ratified in 1648.";

// Synthetic Devanagari and Vedic material; not quotations from any source.
export const KA = cp(0x0915);
export const KHA = cp(0x0916);
export const UDATTA = cp(0x0951);
export const VIRAMA = cp(0x094d);

export const deps = (): WorkflowDeps => deterministicIdClock();

export function input(overrides: Partial<WorkflowInput> = {}): WorkflowInput {
  return {
    pdfPath: overrides.pdfPath ?? pdfFile([{ lines: [words(SENTENCE)] }]),
    maxBytes: 1_000_000,
    rightsStatement: "My own legitimately obtained copy, for private research.",
    question: "When was the treaty ratified?",
    query: "the treaty was ratified in 1648",
    occurrence: 1,
    acceptEvidenceKind: true,
    target: "The treaty was ratified in 1648.",
    ...overrides,
  };
}
