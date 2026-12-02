import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { WhyTrace } from "@risewise/tarka-core";
import { describe, expect, it } from "vitest";
import { type CliIO, EXIT, main } from "../src/cli.js";
import { deterministicIdClock } from "../src/ids.js";
import { pdfFile, REPEATED, SENTENCE, tempDir, tempFile, words } from "./fixtures.js";

/*
 * The command line: flags, explicit decisions, prompts and exit codes. Most
 * cases call `main` in process with captured output; the last block runs the
 * real entry point through tsx, as `pnpm demo` does.
 */

interface Captured {
  code: number;
  out: string;
  err: string;
  asked: string[];
}

async function cli(
  args: readonly string[],
  options: { answers?: (string | undefined)[]; cwd?: string } = {},
): Promise<Captured> {
  const out: string[] = [];
  const err: string[] = [];
  const asked: string[] = [];
  const answers = options.answers;
  const io: CliIO = {
    out: (l) => out.push(l),
    err: (l) => err.push(l),
    cwd: options.cwd ?? tempDir(),
    ...(answers === undefined
      ? {}
      : {
          prompt: async (q: string) => {
            asked.push(q);
            return answers.shift();
          },
        }),
  };
  const code = await main(args, io, deterministicIdClock());
  return { code, out: out.join("\n"), err: err.join("\n"), asked };
}

const pdf = () => pdfFile([{ lines: [words(SENTENCE)] }]);

function flags(overrides: Record<string, string | undefined> = {}): string[] {
  const all: Record<string, string | undefined> = {
    pdf: pdf(),
    "max-bytes": "1000000",
    "rights-attestation": "My own copy, for private research.",
    question: "When was the treaty ratified?",
    query: "the treaty was ratified in 1648",
    occurrence: "1",
    "accept-evidence-kind": "yes",
    target: "The treaty was ratified in 1648.",
    ...overrides,
  };
  return Object.entries(all).flatMap(([k, v]) => (v === undefined ? [] : [`--${k}`, v]));
}

describe("flags and exit codes", () => {
  it("completes with every decision given as a flag", async () => {
    const r = await cli(flags());
    expect(r.err).toBe("");
    expect(r.code).toBe(EXIT.OK);
    expect(r.out).toContain('quoted text (verbatim): "the treaty was ratified in 1648"');
    expect(r.out).toContain("EVIDENCE kind acceptance: ACCEPTED by you");
    expect(r.out).toContain('Conclusion: "The treaty was ratified in 1648." — UNVERIFIED');
    expect(r.out).toContain('"The treaty was ratified in 1648." [candidate conclusion]: UNSOURCED');
    expect(r.out).toContain("(ACCEPTANCE_USE_NOT_ENABLED)");
    expect(r.out).toContain("UNMET RELATIONSHIP_ACCEPTANCE");
    expect(r.out).toContain("check GRAPHEME_BOUNDARIES: PASS");
    expect(r.out).toContain("grapheme environment: MATCHED");
    expect(r.out).toContain("licence USER_ATTESTED_UNVERIFIED");
    expect(r.out).not.toMatch(/DIRECTLY_SOURCED|VERIFIED by|evidence-backed/);
  });

  it("prints help and refuses unknown or positional arguments", async () => {
    expect((await cli(["--help"])).code).toBe(EXIT.OK);
    expect((await cli(["--help"])).out).toContain("--max-bytes <n>");
    expect((await cli([...flags(), "--accept-all"])).code).toBe(EXIT.USAGE);
    expect((await cli([...flags(), "extra"])).code).toBe(EXIT.USAGE);
  });

  it("requires --max-bytes explicitly and validates it before reading anything", async () => {
    const missing = await cli(flags({ "max-bytes": undefined }));
    expect(missing.code).toBe(EXIT.USAGE);
    expect(missing.err).toContain("--max-bytes is required");
    expect(missing.out).toBe("");
    for (const bad of ["0", "-5", "10MB", "1e6"]) {
      const r = await cli(flags({ "max-bytes": bad }));
      expect(r.code).toBe(EXIT.USAGE);
      expect(r.out).toBe("");
    }
  });

  it("never infers the rights attestation from other flags", async () => {
    const r = await cli(flags({ "rights-attestation": undefined }));
    expect(r.code).toBe(EXIT.USAGE);
    expect(r.err).toContain("--rights-attestation is required");
    expect(r.out).not.toContain("Acquired");
    const blank = await cli(flags({ "rights-attestation": "   " }));
    expect(blank.code).toBe(EXIT.USAGE);
  });

  it("never infers the EVIDENCE kind acceptance from other flags", async () => {
    const r = await cli(flags({ "accept-evidence-kind": undefined }));
    expect(r.code).toBe(EXIT.USAGE);
    expect(r.err).toContain("--accept-evidence-kind is required");
    expect(r.out).not.toContain("acceptance recorded");
    for (const value of ["true", "y", "YES", "1", ""]) {
      const v = await cli(flags({ "accept-evidence-kind": value }));
      expect(v.code).toBe(EXIT.USAGE);
      expect(v.out).toBe("");
    }
  });

  it("records no acceptance when the flag says no", async () => {
    const r = await cli(flags({ "accept-evidence-kind": "no" }));
    expect(r.code).toBe(EXIT.OK);
    expect(r.out).toContain("DECLINED by you — no acceptance was recorded");
    expect(r.out).toContain("UNMET EVIDENCE_CLASSIFICATION");
    expect(r.out).toContain("active: none");
  });

  it("requires the question, query and target", async () => {
    for (const name of ["question", "query", "target", "pdf"]) {
      const r = await cli(flags({ [name]: undefined }));
      expect(r.code).toBe(EXIT.USAGE);
      expect(r.err).toContain(`--${name} is required`);
    }
  });

  it("exits 3 for a missing file and 4 for rejected or unreadable PDFs", async () => {
    expect((await cli(flags({ pdf: "no-such-file.pdf" }))).code).toBe(EXIT.FILE);
    expect((await cli(flags({ pdf: tempFile("plain text") }))).code).toBe(EXIT.INGESTION);
    expect((await cli(flags({ pdf: tempFile(new Uint8Array()) }))).code).toBe(EXIT.INGESTION);
    expect((await cli(flags({ pdf: tempFile("%PDF-1.7\nbroken\n") }))).code).toBe(EXIT.INGESTION);
    const tooLarge = await cli(flags({ "max-bytes": "100" }));
    expect(tooLarge.code).toBe(EXIT.INGESTION);
    expect(tooLarge.err).toContain("TOO_LARGE");
  });

  it("exits 5 for no match or an invalid query", async () => {
    const none = await cli(flags({ query: "The Treaty" }));
    expect(none.code).toBe(EXIT.SEARCH);
    expect(none.out).toContain("NO_MATCH");
    const empty = await cli(flags({ query: "" }));
    expect(empty.code).toBe(EXIT.SEARCH);
    expect(empty.out).toContain("INVALID_QUERY — the query is empty");
  });

  it("lists occurrences and exits 6 when none is chosen; refuses an unlisted one", async () => {
    const path = pdfFile([{ lines: [words(REPEATED)] }]);
    const query = "treaty was ratified in 1648";
    const list = await cli(flags({ pdf: path, query, occurrence: undefined }));
    expect(list.code).toBe(EXIT.OCCURRENCE);
    expect(list.out).toContain("[1] PDF page 1, code points 4–31");
    expect(list.out).toContain("[2] PDF page 1, code points 49–76");
    expect(list.err).toContain("--occurrence <n>");
    const second = await cli(flags({ pdf: path, query: "treaty", occurrence: "2" }));
    expect(second.code).toBe(EXIT.OK);
    expect(second.out).toContain("code points 49–55");
    expect((await cli(flags({ pdf: path, query, occurrence: "3" }))).code).toBe(EXIT.OCCURRENCE);
    expect((await cli(flags({ pdf: path, occurrence: "0" }))).code).toBe(EXIT.USAGE);
    expect((await cli(flags({ pdf: path, occurrence: "first" }))).code).toBe(EXIT.USAGE);
  });

  it("resolves relative paths against the directory the command was run from", async () => {
    const path = pdf();
    const r = await cli(flags({ pdf: basename(path) }), { cwd: dirname(path) });
    expect(r.code).toBe(EXIT.OK);
  });
});

describe("--json", () => {
  it("writes exactly the run's WhyTrace to a new file", async () => {
    const out = `${tempDir()}/trace-${Date.now()}.json`;
    const r = await cli([...flags(), "--json", out]);
    expect(r.code).toBe(EXIT.OK);
    const trace = WhyTrace.parse(JSON.parse(readFileSync(out, "utf8")));
    expect(trace.conclusion.status).toBe("UNVERIFIED");
    expect(trace.grounding.every((g) => g.classification === "UNSOURCED")).toBe(true);
    expect(r.out).toContain(trace.run.runId);
  });

  it("never overwrites an existing file", async () => {
    const existing = tempFile("keep me", "existing.json");
    const r = await cli([...flags(), "--json", existing]);
    expect(r.code).toBe(EXIT.OUTPUT);
    expect(r.err).toContain("never overwritten");
    expect(readFileSync(existing, "utf8")).toBe("keep me");
  });
});

describe("interactive prompts", () => {
  it("asks for each missing decision and re-asks until the answer is explicit", async () => {
    const r = await cli(["--pdf", pdf()], {
      answers: [
        "", // max bytes: re-asked
        "1000000",
        "My own copy, for private research.",
        "When was the treaty ratified?",
        "absent words", // no match: asked for another search
        "the treaty",
        "9", // out of range: re-asked
        "1",
        "y", // not explicit: re-asked
        "yes",
        "The treaty was ratified in 1648.",
      ],
    });
    expect(r.err).toBe("");
    expect(r.code).toBe(EXIT.OK);
    expect(r.asked).toEqual([
      "Maximum PDF size in bytes (there is no default): ",
      "Maximum PDF size in bytes (there is no default): ",
      "Your statement: ",
      "Research question: ",
      "Exact text to search for: ",
      "Another exact search text (empty to stop): ",
      "Occurrence to use as evidence (1–1): ",
      "Occurrence to use as evidence (1–1): ",
      "Accept the EVIDENCE kind for this quotation in this question? Type yes or no: ",
      "Accept the EVIDENCE kind for this quotation in this question? Type yes or no: ",
      "Target proposition (what the quotation is recorded as supporting): ",
    ]);
    expect(r.out).toContain("Rights attestation (DR-028)");
    expect(r.out).toContain("EVIDENCE kind acceptance: ACCEPTED by you");
  });

  it("stops without a decision at end of input", async () => {
    const r = await cli(flags({ "accept-evidence-kind": undefined }), { answers: [] });
    expect(r.code).toBe(EXIT.USAGE);
    expect(r.err).toContain("no answer for --accept-evidence-kind");
  });
});

describe("the real entry point (tsx, as `pnpm demo` runs it)", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const tsxCli = createRequire(`${root}package.json`).resolve("tsx/cli");
  const entry = fileURLToPath(new URL("../src/main.ts", import.meta.url));
  const run = (args: readonly string[]) =>
    spawnSync(process.execPath, [tsxCli, entry, ...args], {
      encoding: "utf8",
      env: { ...process.env, INIT_CWD: tempDir() },
      timeout: 60_000,
    });

  it("runs the workflow in a child process and returns the exit code", () => {
    const out = `${tempDir()}/child-trace-${Date.now()}.json`;
    const ok = run([...flags(), "--json", out]);
    expect(ok.status).toBe(EXIT.OK);
    expect(ok.stdout).toContain("— UNVERIFIED");
    expect(existsSync(out)).toBe(true);
    // PDF.js's known canvas warnings are replaced by one explanatory note.
    expect(ok.stderr).not.toContain("@napi-rs/canvas");
    expect(ok.stderr).toContain("PDF.js page rendering is not installed");
    expect(run(flags({ "max-bytes": undefined })).status).toBe(EXIT.USAGE);
    expect(run(flags({ occurrence: undefined })).status).toBe(EXIT.OCCURRENCE);
  }, 120_000);
});
