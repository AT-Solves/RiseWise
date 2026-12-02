import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  GRAPHEME_PIN,
  type GraphemeRuntime,
  type GraphemeSegmenter,
  UNICODE_17_DATA_SHA256,
} from "../src/grapheme.js";

/*
 * Test-only support for DR-095 / ADR-0045. Everything here is derived from the
 * vendored, hash-verified Unicode 17.0.0 data. The reference segmenters are
 * deterministic test doubles written rule by rule from UAX #29 (revision 47,
 * and revision 47 with only GB9c replaced by the revision-49 text); they are
 * never used at run time. No Unicode 18 data is used.
 */

export const UNICODE_17_DIR = fileURLToPath(new URL("./fixtures/unicode-17.0.0/", import.meta.url));

export type DataFile = keyof typeof UNICODE_17_DATA_SHA256;

export const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

/** Reads a vendored file, refusing it unless its SHA-256 is the approved value. */
export function readVerified(file: DataFile): string {
  const bytes = readFileSync(`${UNICODE_17_DIR}${file}`);
  if (sha256(bytes) !== UNICODE_17_DATA_SHA256[file]) {
    throw new Error(`${file} does not match its approved SHA-256 (ADR-0045 §2.7)`);
  }
  return bytes.toString("utf8");
}

export interface Properties {
  /** Grapheme_Cluster_Break */
  gcb(cp: number): string;
  /** Indic_Conjunct_Break */
  incb(cp: number): string;
  extPict(cp: number): boolean;
}

function propertyMap(text: string, field: number, want?: (fields: string[]) => boolean) {
  const map = new Map<number, string>();
  for (const line of text.split("\n")) {
    const body = (line.split("#")[0] ?? "").trim();
    if (body === "") continue;
    const fields = body.split(";").map((f) => f.trim());
    if (want !== undefined && !want(fields)) continue;
    const [lo, hi] = (fields[0] ?? "").split("..");
    const value = fields[field] ?? "";
    for (let c = Number.parseInt(lo ?? "", 16); c <= Number.parseInt(hi ?? lo ?? "", 16); c++) {
      map.set(c, value);
    }
  }
  return map;
}

let cachedProperties: Properties | undefined;
export function unicode17Properties(): Properties {
  if (cachedProperties !== undefined) return cachedProperties;
  const gcb = propertyMap(readVerified("auxiliary/GraphemeBreakProperty.txt"), 1);
  const incb = propertyMap(readVerified("DerivedCoreProperties.txt"), 2, (f) => f[1] === "InCB");
  const ep = propertyMap(
    readVerified("emoji/emoji-data.txt"),
    1,
    (f) => f[1] === "Extended_Pictographic",
  );
  cachedProperties = {
    gcb: (c) => gcb.get(c) ?? "Other",
    incb: (c) => incb.get(c) ?? "None",
    extPict: (c) => ep.has(c),
  };
  return cachedProperties;
}

export interface ConformanceCase {
  readonly line: string;
  readonly codePoints: readonly number[];
  /** Expected boundaries, as code-point offsets including 0 and n. */
  readonly boundaries: readonly number[];
}

export function graphemeBreakTest17(): ConformanceCase[] {
  return readVerified("auxiliary/GraphemeBreakTest.txt")
    .split("\n")
    .map((l) => (l.split("#")[0] ?? "").trim())
    .filter((l) => l !== "")
    .map((line) => {
      const codePoints: number[] = [];
      const boundaries: number[] = [];
      for (const token of line.split(/\s+/)) {
        if (token === "÷") boundaries.push(codePoints.length);
        else if (token !== "×") codePoints.push(Number.parseInt(token, 16));
      }
      return { line, codePoints, boundaries };
    });
}

// --- reference segmenters (test doubles) --------------------------------------------------------

export type RuleVariant = "REV47" | "REV49_GB9C" | "WITHOUT_GB9C";

/** UAX #29 revision 47 GB9c, or the revision-49 GB9c text, or no GB9c at all. */
function gb9c(cps: readonly number[], k: number, p: Properties, variant: RuleVariant): boolean {
  if (variant === "WITHOUT_GB9C") return false;
  if (variant === "REV47") {
    // \p{InCB=Consonant} [\p{InCB=Extend}\p{InCB=Linker}]* \p{InCB=Linker} [\p{InCB=Extend}\p{InCB=Linker}]* × \p{InCB=Consonant}
    let j = k - 1;
    let linker = false;
    while (j >= 0 && ["Extend", "Linker"].includes(p.incb(cps[j] ?? -1))) {
      if (p.incb(cps[j] ?? -1) === "Linker") linker = true;
      j--;
    }
    return linker && j >= 0 && p.incb(cps[j] ?? -1) === "Consonant";
  }
  // Revision 49: \p{InCB=Linker} \p{InCB=Extend}* × \p{InCB=Consonant}
  let j = k - 1;
  while (j >= 0 && p.incb(cps[j] ?? -1) === "Extend") j--;
  return j >= 0 && p.incb(cps[j] ?? -1) === "Linker";
}

/** Break positions (code points, 0 and n included) under UAX #29 grapheme rules GB1–GB999. */
export function referenceBoundaries(
  cps: readonly number[],
  p: Properties,
  variant: RuleVariant,
): number[] {
  const out = [0];
  const g = (i: number) => p.gcb(cps[i] ?? -1);
  for (let k = 1; k < cps.length; k++) {
    const L = g(k - 1);
    const R = g(k);
    let brk: boolean;
    if (L === "CR" && R === "LF")
      brk = false; // GB3
    else if (["Control", "CR", "LF"].includes(L))
      brk = true; // GB4
    else if (["Control", "CR", "LF"].includes(R))
      brk = true; // GB5
    else if (L === "L" && ["L", "V", "LV", "LVT"].includes(R))
      brk = false; // GB6
    else if (["LV", "V"].includes(L) && ["V", "T"].includes(R))
      brk = false; // GB7
    else if (["LVT", "T"].includes(L) && R === "T")
      brk = false; // GB8
    else if (R === "Extend" || R === "ZWJ")
      brk = false; // GB9
    else if (R === "SpacingMark")
      brk = false; // GB9a
    else if (L === "Prepend")
      brk = false; // GB9b
    else if (p.incb(cps[k] ?? -1) === "Consonant" && gb9c(cps, k, p, variant))
      brk = false; // GB9c
    else if (
      p.extPict(cps[k] ?? -1) &&
      L === "ZWJ" &&
      (() => {
        let j = k - 2;
        while (j >= 0 && g(j) === "Extend") j--;
        return j >= 0 && p.extPict(cps[j] ?? -1);
      })()
    )
      brk = false; // GB11
    else if (
      L === "Regional_Indicator" &&
      R === "Regional_Indicator" &&
      (() => {
        let count = 0;
        for (let j = k - 1; j >= 0 && g(j) === "Regional_Indicator"; j--) count++;
        return count % 2 === 1;
      })()
    )
      brk = false; // GB12, GB13
    else brk = true; // GB999
    if (brk) out.push(k);
  }
  if (cps.length > 0) out.push(cps.length);
  return out;
}

/** A deterministic segmenter double over the vendored Unicode 17 data. */
export function referenceSegmenter(
  variant: RuleVariant,
  /** `null`: the segmenter reports no resolved locale. */
  resolvedLocale: string | null = GRAPHEME_PIN.locale,
): GraphemeSegmenter {
  const p = unicode17Properties();
  return {
    resolvedLocale: resolvedLocale ?? undefined,
    *segment(text) {
      const cps = [...text];
      const b = referenceBoundaries(
        cps.map((c) => c.codePointAt(0) ?? -1),
        p,
        variant,
      );
      for (let i = 0; i + 1 < b.length; i++) yield cps.slice(b[i], b[i + 1]).join("");
    },
  };
}

/**
 * A runtime double whose reported metadata stays fixed at the pin (Node.js
 * 24.23.0, ICU 78.3, Unicode 17.0) unless a test overrides it, so that a test
 * aimed at the self-test cannot pass through VERSION_MISMATCH by accident.
 */
export function pinnedRuntime(
  segmenter: GraphemeSegmenter | undefined | (() => GraphemeSegmenter | undefined),
  overrides: Partial<Omit<GraphemeRuntime, "createSegmenter">> = {},
): GraphemeRuntime & { requestedLocales: string[] } {
  const requestedLocales: string[] = [];
  return {
    nodeVersion: GRAPHEME_PIN.nodeVersion,
    icuVersion: GRAPHEME_PIN.icuVersion,
    unicodeVersion: GRAPHEME_PIN.unicodeVersion,
    v8Version: "13.6.233.17-node.66",
    ...overrides,
    requestedLocales,
    createSegmenter(locale) {
      requestedLocales.push(locale);
      return typeof segmenter === "function" ? segmenter() : segmenter;
    },
  };
}

// --- closed form (ADR-0045 §2.2) ---------------------------------------------------------------

export type Verdict = "ESTABLISHED_BOUNDARY" | "ESTABLISHED_SPLIT" | "CONTEXT_DEPENDENT";

/** The revision-47 closed form of ADR-0045 §2.2, from property data only. */
export function closedForm(cps: readonly number[], k: number, p: Properties): Verdict {
  const n = cps.length;
  if (k === 0) {
    return ["Control", "CR"].includes(p.gcb(cps[0] ?? -1))
      ? "ESTABLISHED_BOUNDARY"
      : "CONTEXT_DEPENDENT";
  }
  if (k === n) {
    return ["Control", "LF"].includes(p.gcb(cps[n - 1] ?? -1))
      ? "ESTABLISHED_BOUNDARY"
      : "CONTEXT_DEPENDENT";
  }
  const before = cps.slice(0, k);
  const at = cps[k] ?? -1;
  if (p.incb(at) === "Consonant" && before.every((c) => ["Extend", "Linker"].includes(p.incb(c))))
    return "CONTEXT_DEPENDENT";
  if (
    p.extPict(at) &&
    p.gcb(cps[k - 1] ?? -1) === "ZWJ" &&
    before.slice(0, -1).every((c) => p.gcb(c) === "Extend")
  )
    return "CONTEXT_DEPENDENT";
  if (p.gcb(at) === "Regional_Indicator" && before.every((c) => p.gcb(c) === "Regional_Indicator"))
    return "CONTEXT_DEPENDENT";
  return referenceBoundaries(cps, p, "REV47").includes(k)
    ? "ESTABLISHED_BOUNDARY"
    : "ESTABLISHED_SPLIT";
}

// --- the differential corpus (`risewise.grapheme.differential-corpus@1`, ADR-0045 §2.6) ---------

const cp = (...points: number[]) => String.fromCodePoint(...points);
const rep = (s: string, m: number) => s.repeat(m);

export interface DifferentialCorpus {
  readonly representatives: readonly number[];
  readonly passages: readonly string[];
  readonly prefixes: readonly string[];
  readonly suffixes: readonly string[];
}

/** The lowest code point (surrogates excluded) of each (GCB, InCB, ExtPict) combination present. */
export function propertyRepresentatives(p: Properties): number[] {
  const seen = new Map<string, number>();
  for (let c = 0; c <= 0x10ffff; c++) {
    if (c >= 0xd800 && c <= 0xdfff) continue;
    const key = `${p.gcb(c)}|${p.incb(c)}|${p.extPict(c)}`;
    if (!seen.has(key)) seen.set(key, c);
  }
  return [...seen.values()];
}

/** Deterministic: no randomness, no seeds; derived only from the vendored data. */
export function differentialCorpus(): DifferentialCorpus {
  const p = unicode17Properties();
  const representatives = propertyRepresentatives(p);
  const singles = representatives.map((c) => cp(c));
  const pairs = singles.flatMap((a) => singles.map((b) => a + b));
  const families: string[] = [];
  const longContexts: string[] = [];
  for (let m = 1; m <= 5; m++) {
    families.push(
      rep(cp(0x0300), m) + cp(0x0915),
      cp(0x094d) + rep(cp(0x0300), m) + cp(0x0915),
      rep(cp(0x0300, 0x094d), m) + cp(0x0915),
      rep(cp(0x0300), m) + cp(0x200d, 0x00a9),
      rep(cp(0x1f1e6), m),
      rep(cp(0x1f1e6), m) + cp(0x0061),
      cp(0x0915) + rep(cp(0x094d), m) + cp(0x0915),
      rep(cp(0x0600), m) + cp(0x0915),
    );
    longContexts.push(
      rep(cp(0x1f1e6), m),
      cp(0x0915) + rep(cp(0x0300), m),
      cp(0x0915, 0x094d) + rep(cp(0x0300), m),
      cp(0x0915) + rep(cp(0x0300), m) + cp(0x094d),
      cp(0x00a9) + rep(cp(0x0300), m),
      cp(0x00a9) + rep(cp(0x0300), m) + cp(0x200d),
      rep(cp(0x094d, 0x0300), m),
    );
  }
  const conformance = graphemeBreakTest17().map((c) => cp(...c.codePoints));
  return {
    representatives,
    passages: [...conformance, ...singles, ...pairs, ...families],
    prefixes: ["", ...singles, ...pairs, ...longContexts],
    suffixes: ["", ...singles, ...pairs],
  };
}
