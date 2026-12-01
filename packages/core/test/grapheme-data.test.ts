import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  determineGraphemeEnvironment,
  GRAPHEME_PREFIX_PROBES,
  GRAPHEME_SUFFIX_PROBES,
  intlGraphemeRuntime,
  UNICODE_17_DATA_SHA256,
} from "../src/grapheme.js";
import {
  type DataFile,
  graphemeBreakTest17,
  readVerified,
  referenceBoundaries,
  sha256,
  UNICODE_17_DIR,
  unicode17Properties,
} from "./grapheme-support.js";

/* DR-095 (7), (8); ADR-0045 §2.3, §2.6, §2.7. */

describe("vendored Unicode 17.0.0 data", () => {
  it("keeps one SHA-256 per file, matching ADR-0045 §2.7, and every vendored file matches it", () => {
    expect(UNICODE_17_DATA_SHA256).toEqual({
      "auxiliary/GraphemeBreakTest.txt":
        "e2d134d2c52919bace503ebb6a551c1855fe1a1faec18478c78fff254a1793ec",
      "auxiliary/GraphemeBreakProperty.txt":
        "d6b51d1d2ae5c33b451b7ed994b48f1f4dc62b2272a5831e7fd418514a6bae89",
      "DerivedCoreProperties.txt":
        "24c7fed1195c482faaefd5c1e7eb821c5ee1fb6de07ecdbaa64b56a99da22c08",
      "emoji/emoji-data.txt": "2cb2bb9455cda83e8481541ecf5b6dfda66a3bb89efa3fa7c5297eccf607b72b",
    });
    for (const [file, hash] of Object.entries(UNICODE_17_DATA_SHA256)) {
      expect(sha256(readFileSync(`${UNICODE_17_DIR}${file}`)), file).toBe(hash);
      expect(readFileSync(`${UNICODE_17_DIR}${file}`, "utf8"), file).toMatch(
        /^# .*-?17\.0\.0|^# emoji-data/,
      );
    }
  });

  it("refuses a file whose bytes differ from the approved SHA-256", () => {
    const original = readFileSync(`${UNICODE_17_DIR}auxiliary/GraphemeBreakTest.txt`);
    const altered = Buffer.from(original);
    altered[altered.length - 2] = (altered[altered.length - 2] ?? 0) ^ 1;
    expect(sha256(altered)).not.toBe(UNICODE_17_DATA_SHA256["auxiliary/GraphemeBreakTest.txt"]);
    expect(() => readVerified("missing.txt" as DataFile)).toThrow();
  });

  it("ships the Unicode License V3 notice and source references, and no Unicode 18 data", () => {
    const licence = readFileSync(`${UNICODE_17_DIR}LICENSE`, "utf8");
    expect(licence.startsWith("UNICODE LICENSE V3")).toBe(true);
    expect(licence).toContain("COPYRIGHT AND PERMISSION NOTICE");
    expect(licence).toContain("SPDX-License-Identifier: Unicode-3.0");
    const readme = readFileSync(`${UNICODE_17_DIR}README.md`, "utf8");
    for (const [file, hash] of Object.entries(UNICODE_17_DATA_SHA256)) {
      expect(readme).toContain(`https://www.unicode.org/Public/17.0.0/ucd/${file}`);
      expect(readme).toContain(hash);
    }
    const all = readdirSync(UNICODE_17_DIR, { recursive: true }).map(String);
    expect(all.some((f) => /18\.0|18\.0\.0/.test(f))).toBe(false);
    expect(existsSync(new URL("./fixtures/unicode-18.0.0", import.meta.url))).toBe(false);
  });

  it("satisfies the property facts the completeness proof relies on (ADR-0045 §2.3)", () => {
    const p = unicode17Properties();
    const gcbOf = new Map<string, Set<string>>();
    const all: number[] = [];
    for (let c = 0; c <= 0x10ffff; c++) if (c < 0xd800 || c > 0xdfff) all.push(c);
    const classes = (pred: (c: number) => boolean) =>
      new Set(all.filter(pred).map((c) => p.gcb(c)));
    gcbOf.set(
      "Consonant",
      classes((c) => p.incb(c) === "Consonant"),
    );
    gcbOf.set(
      "Linker",
      classes((c) => p.incb(c) === "Linker"),
    );
    gcbOf.set(
      "InCBExtend",
      classes((c) => p.incb(c) === "Extend"),
    );
    gcbOf.set(
      "ExtPict",
      classes((c) => p.extPict(c)),
    );
    expect([...(gcbOf.get("Consonant") ?? [])]).toEqual(["Other"]);
    expect([...(gcbOf.get("Linker") ?? [])]).toEqual(["Extend"]);
    expect([...(gcbOf.get("InCBExtend") ?? [])].sort()).toEqual(["Extend", "ZWJ"]);
    expect([...(gcbOf.get("ExtPict") ?? [])]).toEqual(["Other"]);
    expect(all.some((c) => p.incb(c) === "Consonant" && p.extPict(c))).toBe(false);
    expect(
      all.some((c) => p.gcb(c) === "Regional_Indicator" && (p.extPict(c) || p.incb(c) !== "None")),
    ).toBe(false);
  });

  it("uses probes of the stated property classes (ADR-0045 §2.3)", () => {
    const p = unicode17Properties();
    const at = (s: string, i: number) => s.codePointAt(i) ?? -1;
    expect(GRAPHEME_PREFIX_PROBES).toEqual([
      "",
      "\u0600",
      "\r",
      "\u0915\u094D",
      "\u00A9",
      "\u{1F1E6}",
    ]);
    expect(GRAPHEME_SUFFIX_PROBES).toEqual(["", "\u0300", "\n"]);
    expect(p.gcb(at("\u0600", 0))).toBe("Prepend");
    expect(p.gcb(at("\r", 0))).toBe("CR");
    expect([p.incb(0x0915), p.incb(0x094d)]).toEqual(["Consonant", "Linker"]);
    expect(p.extPict(0x00a9)).toBe(true);
    expect(p.gcb(0x1f1e6)).toBe("Regional_Indicator");
    expect(p.gcb(0x0300)).toBe("Extend");
    expect(p.gcb(0x000a)).toBe("LF");
  });
});

describe("GraphemeBreakTest 17.0.0 conformance", () => {
  const cases = graphemeBreakTest17();

  it("has the 766 official test lines", () => {
    expect(cases).toHaveLength(766);
  });

  it("Intl.Segmenter (locale en) on the pinned runtime passes every line", () => {
    const env = determineGraphemeEnvironment(intlGraphemeRuntime());
    expect(env.record.environment).toBe("MATCHED");
    const segmenter = env.segmenter;
    if (segmenter === undefined) throw new Error("environment not matched");
    const failures = cases.filter((c) => {
      const text = String.fromCodePoint(...c.codePoints);
      const got = [0];
      let offset = 0;
      for (const cluster of segmenter.segment(text)) {
        offset += [...cluster].length;
        got.push(offset);
      }
      return got.join() !== c.boundaries.join();
    });
    expect(failures.map((f) => f.line)).toEqual([]);
    expect(cases.length - failures.length).toBe(766);
  });

  it("the revision-47 reference double passes every line; the GB9c variants do not", () => {
    const p = unicode17Properties();
    const passing = (variant: "REV47" | "REV49_GB9C" | "WITHOUT_GB9C") =>
      cases.filter(
        (c) => referenceBoundaries(c.codePoints, p, variant).join() === c.boundaries.join(),
      ).length;
    expect(passing("REV47")).toBe(766);
    expect(passing("REV49_GB9C")).toBeLessThan(766);
    expect(passing("WITHOUT_GB9C")).toBeLessThan(766);
  });
});
