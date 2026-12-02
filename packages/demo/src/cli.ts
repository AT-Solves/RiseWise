import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { intlGraphemeRuntime } from "@risewise/core";
import { TarkaRuleViolation } from "@risewise/tarka-core";
import { WorkbenchError } from "@risewise/workbench";
import { systemIdClock } from "./ids.js";
import { renderFileProblem, renderReport, renderSearch } from "./report.js";
import {
  createSession,
  DemoError,
  type OccurrenceChoice,
  parseMaxBytes,
  type WorkflowDeps,
  type WorkflowResult,
} from "./workflow.js";

/*
 * Command-line front end of the M7 demonstrator (DR-096). Each user decision
 * is taken from its own flag or, on an interactive terminal, asked for
 * explicitly; none is inferred from another flag. Without a terminal, a
 * missing decision stops the run with a non-zero exit code.
 */

export const EXIT = {
  OK: 0,
  INTERNAL: 1,
  USAGE: 2,
  FILE: 3,
  INGESTION: 4,
  SEARCH: 5,
  OCCURRENCE: 6,
  OUTPUT: 7,
} as const;

export const USAGE = `RiseWise local research demonstrator (development tool; in memory only)

Usage: pnpm demo [options]

Required (asked for on an interactive terminal when omitted):
  --pdf <path>                  local PDF file
  --max-bytes <n>               maximum PDF size in bytes (no default)
  --rights-attestation <text>   your own statement of your right to use this file (DR-028)
  --question <text>             the research question
  --query <text>                exact text to search for (code points; nothing normalised)
  --occurrence <n>              the numbered occurrence to use as evidence
  --accept-evidence-kind <yes|no>
                                whether you accept the quotation's EVIDENCE kind (DR-077)
  --target <text>               the proposition the quotation is recorded as supporting
Optional:
  --json <path>                 also write the run's WhyTrace as JSON to a new file
  --help                        show this help

Exit codes: 0 completed; 1 internal error; 2 usage or missing decision; 3 file problem;
4 ingestion rejected or failed; 5 invalid query or no match; 6 occurrence not selected or
invalid; 7 the JSON file could not be written.`;

export interface CliIO {
  readonly out: (line: string) => void;
  readonly err: (line: string) => void;
  /** Asks the user; resolves undefined at end of input. Absent when not interactive. */
  readonly prompt?: (question: string) => Promise<string | undefined>;
  /** The directory relative paths are resolved against. */
  readonly cwd: string;
  readonly writeNewFile?: (path: string, data: string) => Promise<void>;
}

const OPTIONS = {
  pdf: { type: "string" },
  "max-bytes": { type: "string" },
  "rights-attestation": { type: "string" },
  question: { type: "string" },
  query: { type: "string" },
  occurrence: { type: "string" },
  "accept-evidence-kind": { type: "string" },
  target: { type: "string" },
  json: { type: "string" },
  help: { type: "boolean" },
} as const;

class Stop extends Error {
  readonly exitCode: number;
  constructor(exitCode: number, message: string) {
    super(message);
    this.exitCode = exitCode;
  }
}

function parseYesNo(value: string): boolean | undefined {
  return value === "yes" ? true : value === "no" ? false : undefined;
}

function parseOccurrence(value: string): number | undefined {
  return /^[1-9][0-9]*$/.test(value) && Number.isSafeInteger(Number(value))
    ? Number(value)
    : undefined;
}

export async function main(
  argv: readonly string[],
  io: CliIO,
  deps: WorkflowDeps,
): Promise<number> {
  let values: Partial<Record<keyof typeof OPTIONS, string | boolean>>;
  try {
    values = parseArgs({
      args: [...argv],
      options: OPTIONS,
      strict: true,
      allowPositionals: false,
    }).values;
  } catch (error) {
    io.err(`${error instanceof Error ? error.message : String(error)}\n\n${USAGE}`);
    return EXIT.USAGE;
  }
  if (values.help === true) {
    io.out(USAGE);
    return EXIT.OK;
  }
  const flag = (name: Exclude<keyof typeof OPTIONS, "help">) =>
    typeof values[name] === "string" ? (values[name] as string) : undefined;

  /** A flag's value, or an explicit answer at the terminal; never a default. */
  const obtain = async <T>(
    name: Exclude<keyof typeof OPTIONS, "help" | "json">,
    question: string,
    parse: (text: string) => T | undefined,
    invalid: string,
  ): Promise<T> => {
    const given = flag(name);
    if (given !== undefined) {
      const parsed = parse(given);
      if (parsed === undefined) throw new Stop(EXIT.USAGE, `--${name}: ${invalid}`);
      return parsed;
    }
    if (io.prompt === undefined) {
      throw new Stop(EXIT.USAGE, `--${name} is required (no terminal to ask on)\n\n${USAGE}`);
    }
    for (;;) {
      const answer = await io.prompt(question);
      if (answer === undefined) throw new Stop(EXIT.USAGE, `no answer for --${name}`);
      const parsed = parse(answer);
      if (parsed !== undefined) return parsed;
      io.out(`  ${invalid}`);
    }
  };
  const text = (t: string) => (t.trim().length > 0 ? t : undefined);

  try {
    // Validate every supplied flag before anything is recorded.
    const maxFlag = flag("max-bytes");
    if (maxFlag !== undefined) parseMaxBytes(maxFlag);
    const occFlag = flag("occurrence");
    if (occFlag !== undefined && parseOccurrence(occFlag) === undefined) {
      throw new Stop(EXIT.USAGE, "--occurrence: must be a whole number from 1");
    }
    const accFlag = flag("accept-evidence-kind");
    if (accFlag !== undefined && parseYesNo(accFlag) === undefined) {
      throw new Stop(EXIT.USAGE, "--accept-evidence-kind: must be exactly yes or no");
    }

    const pdf = await obtain("pdf", "PDF file path: ", text, "a path is required");
    const maxBytes = await obtain(
      "max-bytes",
      "Maximum PDF size in bytes (there is no default): ",
      (t) => {
        try {
          return parseMaxBytes(t);
        } catch {
          return undefined;
        }
      },
      "a positive whole number of bytes is required",
    );
    const session = createSession(deps);
    io.out(`Private research workspace ${session.ids.workspaceId} created (in memory).`);
    if (flag("rights-attestation") === undefined && io.prompt !== undefined) {
      io.out(
        "Rights attestation (DR-028): state in your own words that you have the right to use this file for private research. It is recorded as given and is not verified.",
      );
    }
    session.attestRights(
      await obtain("rights-attestation", "Your statement: ", text, "a statement is required"),
    );
    session.ask(await obtain("question", "Research question: ", text, "a question is required"));

    const path = resolve(io.cwd, pdf);
    io.out(`Reading ${JSON.stringify(path)} …`);
    const ingested = await session.ingest(path, maxBytes);
    if (ingested.result === "FILE_ERROR") throw new Stop(EXIT.FILE, renderFileProblem(ingested));
    if (ingested.result === "REJECTED") {
      throw new Stop(EXIT.INGESTION, `Rejected (${ingested.reason}): ${ingested.message}.`);
    }
    if (ingested.result === "BLOCKED") {
      throw new Stop(EXIT.INGESTION, `Blocked: ${ingested.blockers.join("; ")}`);
    }
    if (ingested.result === "PARSE_FAILED") {
      throw new Stop(
        EXIT.INGESTION,
        `The PDF could not be read (${ingested.reason}): ${ingested.message}. The original bytes were kept in memory only for this session.`,
      );
    }
    if (ingested.result !== "INDEXED") throw new Error("unexpected ingestion result");
    const pdfFile = ingested.outcome.acquisition.manifest.files[0];
    io.out(
      `Acquired: SHA-256 ${pdfFile?.sha256}; ${ingested.snapshot.pages.length} page(s), ${ingested.snapshot.passages.length} with a text layer.`,
    );

    let search = session.search(
      await obtain(
        "query",
        "Exact text to search for: ",
        // Passed to search exactly as given; search itself reports an invalid query.
        (t) => t,
        "",
      ),
    );
    for (;;) {
      for (const line of renderSearch(search.response, search.choices)) io.out(line);
      if (search.response.outcome === "MATCHES") break;
      if (io.prompt === undefined || flag("query") !== undefined) {
        throw new Stop(EXIT.SEARCH, `Nothing to anchor: ${search.response.outcome}.`);
      }
      const again = await io.prompt("Another exact search text (empty to stop): ");
      if (again === undefined || again.length === 0) {
        throw new Stop(EXIT.SEARCH, `Nothing to anchor: ${search.response.outcome}.`);
      }
      search = session.search(again);
    }

    const choices: readonly OccurrenceChoice[] = search.choices;
    if (flag("occurrence") === undefined && io.prompt === undefined) {
      throw new Stop(
        EXIT.OCCURRENCE,
        `Choose one of the ${choices.length} occurrence(s) above with --occurrence <n>.`,
      );
    }
    // A flag value is used as given (an out-of-range number is refused by the selection step);
    // at the terminal the user is asked again until the number is in range.
    const occurrenceFlag = flag("occurrence");
    const chosen =
      occurrenceFlag !== undefined
        ? Number(occurrenceFlag)
        : await obtain(
            "occurrence",
            `Occurrence to use as evidence (1–${choices.length}): `,
            (t) => {
              const n = parseOccurrence(t);
              return n !== undefined && n <= choices.length ? n : undefined;
            },
            `choose a number from 1 to ${choices.length}`,
          );
    let selected: ReturnType<typeof session.select>;
    try {
      selected = session.select(chosen);
    } catch (error) {
      if (error instanceof DemoError && error.code === "INVALID_OCCURRENCE") {
        throw new Stop(EXIT.OCCURRENCE, error.message);
      }
      throw error;
    }
    io.out(`Quoted text (verbatim): ${JSON.stringify(selected.anchored.quotedText)}`);
    io.out(
      "Recorded: the quotation as a proposition, its verbatim EvidenceAnchor, and a proposed EVIDENCE kind (not yet accepted).",
    );

    const accepted = await obtain(
      "accept-evidence-kind",
      "Accept the EVIDENCE kind for this quotation in this question? Type yes or no: ",
      parseYesNo,
      "type exactly yes or no",
    );
    const decision = session.decideEvidenceKind(accepted);
    io.out(
      accepted ? "EVIDENCE kind acceptance recorded." : "Declined: no acceptance was recorded.",
    );
    const claim = session.claim(
      await obtain(
        "target",
        "Target proposition (what the quotation is recorded as supporting): ",
        text,
        "a proposition is required",
      ),
    );
    const outcome = session.run();
    const complete: Extract<WorkflowResult, { stage: "COMPLETE" }> = {
      stage: "COMPLETE",
      session,
      source: { path: ingested.path, outcome: ingested.outcome, snapshot: ingested.snapshot },
      search: search.response,
      selected,
      decision,
      claim,
      result: outcome,
    };
    io.out("");
    io.out(renderReport(complete));

    const jsonFlag = flag("json");
    if (jsonFlag !== undefined) {
      const jsonPath = resolve(io.cwd, jsonFlag);
      const write = io.writeNewFile ?? ((p, d) => writeFile(p, d, { flag: "wx" }));
      try {
        await write(jsonPath, `${JSON.stringify(outcome.trace, null, 2)}\n`);
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        throw new Stop(
          EXIT.OUTPUT,
          `The WhyTrace was not written to ${JSON.stringify(jsonPath)} (${code ?? String(error)}${
            code === "EEXIST" ? "; existing files are never overwritten" : ""
          }).`,
        );
      }
      io.out(`WhyTrace written to ${JSON.stringify(jsonPath)}.`);
    }
    return EXIT.OK;
  } catch (error) {
    if (error instanceof Stop) {
      io.err(error.message);
      return error.exitCode;
    }
    if (error instanceof DemoError) {
      io.err(`${error.code}: ${error.message}`);
      return EXIT.USAGE;
    }
    if (error instanceof WorkbenchError || error instanceof TarkaRuleViolation) {
      io.err(`Refused (${error.code}): ${error.message}. Nothing further was recorded.`);
      return EXIT.INTERNAL;
    }
    io.err(`Internal error: ${error instanceof Error ? error.message : String(error)}`);
    return EXIT.INTERNAL;
  }
}

/** A line-by-line prompt over the terminal; resolves undefined at end of input. */
function terminalPrompt(): {
  prompt: (q: string) => Promise<string | undefined>;
  close: () => void;
} {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  let closed = false;
  rl.on("close", () => {
    closed = true;
  });
  return {
    prompt: async (question) => {
      if (closed) return undefined;
      const ended = new Promise<undefined>((r) => rl.once("close", () => r(undefined)));
      return Promise.race([rl.question(question), ended]);
    },
    close: () => rl.close(),
  };
}

/** Runs the command line in this process (see main.ts). */
export async function cli(): Promise<void> {
  const interactive = process.stdin.isTTY === true && process.stdout.isTTY === true;
  const terminal = interactive ? terminalPrompt() : undefined;
  const code = await main(
    process.argv.slice(2),
    {
      out: (line) => process.stdout.write(`${line}\n`),
      err: (line) => process.stderr.write(`${line}\n`),
      ...(terminal === undefined ? {} : { prompt: terminal.prompt }),
      // pnpm runs scripts from the workspace root; INIT_CWD is where the user ran the command.
      cwd: process.env["INIT_CWD"] ?? process.cwd(),
    },
    { ...systemIdClock(), grapheme: intlGraphemeRuntime() },
  );
  terminal?.close();
  process.exitCode = code;
}
