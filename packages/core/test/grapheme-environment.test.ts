import { describe, expect, it } from "vitest";
import {
  determineGraphemeEnvironment,
  GRAPHEME_CANARIES,
  GRAPHEME_PIN,
  type GraphemeSegmenter,
  graphemeSelfTestFailures,
  intlGraphemeRuntime,
  SegmentationRecord,
} from "../src/grapheme.js";
import { pinnedRuntime, referenceSegmenter } from "./grapheme-support.js";

/*
 * Environment determination and the self-test `risewise.grapheme.self-test@1`
 * (DR-095 (3); ADR-0045 §2.4), exercised through injected segmenters. Every
 * double reports the pinned metadata (Node.js 24.23.0, ICU 78.3, Unicode 17.0)
 * unless a test changes it on purpose, so a canary failure is never masked by
 * VERSION_MISMATCH.
 */

const env = (runtime: Parameters<typeof determineGraphemeEnvironment>[0]) =>
  determineGraphemeEnvironment(runtime);

describe("self-test canaries", () => {
  it("are exactly L0, S1′ (conjunct canary) and the two revision-49 GB9c discriminators S2, S3", () => {
    expect(GRAPHEME_CANARIES).toEqual([
      { id: "S1′", text: "\u0915\u094D\u0924", offset: 2, boundary: false },
      { id: "S2", text: "\u094D\u0915", offset: 1, boundary: true },
      { id: "S3", text: "a\u094D\u0924", offset: 2, boundary: true },
    ]);
  });

  it("revision-47 behaviour passes all checks", () => {
    expect(graphemeSelfTestFailures(referenceSegmenter("REV47"))).toEqual([]);
  });

  it("revision-49 GB9c behaviour fails S2 and S3 only", () => {
    expect(graphemeSelfTestFailures(referenceSegmenter("REV49_GB9C"))).toEqual(["S2", "S3"]);
  });

  it("a segmenter without the conjunct rule fails S1′ only", () => {
    expect(graphemeSelfTestFailures(referenceSegmenter("WITHOUT_GB9C"))).toEqual(["S1′"]);
  });

  it("an unresolved locale fails L0 only", () => {
    expect(graphemeSelfTestFailures(referenceSegmenter("REV47", "en-US"))).toEqual(["L0"]);
    expect(graphemeSelfTestFailures(referenceSegmenter("REV47", null))).toEqual(["L0"]);
  });

  it("a segmenter that throws or drops text fails every canary", () => {
    const throwing: GraphemeSegmenter = {
      resolvedLocale: "en",
      segment() {
        throw new Error("boom");
      },
    };
    const lossy: GraphemeSegmenter = {
      resolvedLocale: "en",
      *segment(text) {
        yield text.slice(1);
      },
    };
    expect(graphemeSelfTestFailures(throwing)).toEqual(["S1′", "S2", "S3"]);
    expect(graphemeSelfTestFailures(lossy)).toEqual(["S1′", "S2", "S3"]);
  });
});

describe("environment determination (fail closed)", () => {
  it("the revision-47 double on pinned metadata is MATCHED and exposes its segmenter", () => {
    const runtime = pinnedRuntime(referenceSegmenter("REV47"));
    const e = env(runtime);
    expect(e.record.environment).toBe("MATCHED");
    expect(e.record.selfTest).toBe("PASSED");
    expect(e.record.selfTestFailures).toBeUndefined();
    expect(e.segmenter).toBeDefined();
    expect(runtime.requestedLocales).toEqual(["en"]);
  });

  it("revision-49 GB9c behaviour is SELF_TEST_FAILED with [S2, S3]; no segmenter is exposed", () => {
    const e = env(pinnedRuntime(referenceSegmenter("REV49_GB9C")));
    expect(e.record).toMatchObject({
      environment: "SELF_TEST_FAILED",
      selfTest: "FAILED",
      selfTestFailures: ["S2", "S3"],
      observed: {
        nodeVersion: "v24.23.0",
        icuVersion: { status: "REPORTED", value: "78.3" },
        unicodeVersion: { status: "REPORTED", value: "17.0" },
      },
    });
    expect(e.segmenter).toBeUndefined();
  });

  it("a conjunct-broken segmenter is SELF_TEST_FAILED with [S1′]", () => {
    const e = env(pinnedRuntime(referenceSegmenter("WITHOUT_GB9C")));
    expect(e.record).toMatchObject({ environment: "SELF_TEST_FAILED", selfTestFailures: ["S1′"] });
    expect(e.segmenter).toBeUndefined();
  });

  it("a locale resolving to en-US is SELF_TEST_FAILED with [L0], recording what it resolved to", () => {
    const e = env(pinnedRuntime(referenceSegmenter("REV47", "en-US")));
    expect(e.record).toMatchObject({
      environment: "SELF_TEST_FAILED",
      selfTestFailures: ["L0"],
      resolvedLocale: { status: "REPORTED", value: "en-US" },
    });
  });

  it("an unavailable or throwing segmenter is SEGMENTER_UNAVAILABLE; the self-test is NOT_RUN", () => {
    for (const runtime of [
      pinnedRuntime(undefined),
      pinnedRuntime(() => {
        throw new Error("no Intl.Segmenter");
      }),
    ]) {
      const e = env(runtime);
      expect(e.record).toMatchObject({
        environment: "SEGMENTER_UNAVAILABLE",
        selfTest: "NOT_RUN",
        resolvedLocale: { status: "NOT_REPORTED" },
      });
      expect(e.record.selfTestFailures).toBeUndefined();
      expect(e.segmenter).toBeUndefined();
    }
  });

  it("an unreported Unicode or ICU version is VERSION_NOT_REPORTED, recorded as NOT_REPORTED", () => {
    const noUnicode = env(
      pinnedRuntime(referenceSegmenter("REV47"), { unicodeVersion: undefined }),
    );
    expect(noUnicode.record).toMatchObject({
      environment: "VERSION_NOT_REPORTED",
      selfTest: "NOT_RUN",
      observed: { unicodeVersion: { status: "NOT_REPORTED" }, icuVersion: { status: "REPORTED" } },
    });
    const noIcu = env(pinnedRuntime(referenceSegmenter("REV47"), { icuVersion: "" }));
    expect(noIcu.record).toMatchObject({
      environment: "VERSION_NOT_REPORTED",
      observed: { icuVersion: { status: "NOT_REPORTED" } },
    });
    expect(noUnicode.segmenter).toBeUndefined();
  });

  it("a mismatched Unicode, ICU or Node.js version is VERSION_MISMATCH; the self-test is NOT_RUN", () => {
    for (const overrides of [
      { unicodeVersion: "16.0" },
      { icuVersion: "77.1" },
      { nodeVersion: "v24.22.3" },
    ]) {
      const e = env(pinnedRuntime(referenceSegmenter("REV47"), overrides));
      expect(e.record).toMatchObject({ environment: "VERSION_MISMATCH", selfTest: "NOT_RUN" });
      expect(e.segmenter).toBeUndefined();
    }
  });

  it("applies the statuses in the approved order", () => {
    // Unavailable outranks unreported versions.
    expect(env(pinnedRuntime(undefined, { unicodeVersion: undefined })).record.environment).toBe(
      "SEGMENTER_UNAVAILABLE",
    );
    // Unreported outranks a mismatch.
    expect(
      env(
        pinnedRuntime(referenceSegmenter("REV47"), {
          unicodeVersion: undefined,
          nodeVersion: "v22.23.5",
        }),
      ).record.environment,
    ).toBe("VERSION_NOT_REPORTED");
    // A mismatch outranks a failing self-test, which is then not run.
    const mismatchAndBadRules = env(
      pinnedRuntime(referenceSegmenter("REV49_GB9C"), { unicodeVersion: "18.0" }),
    );
    expect(mismatchAndBadRules.record).toMatchObject({
      environment: "VERSION_MISMATCH",
      selfTest: "NOT_RUN",
    });
    expect(mismatchAndBadRules.record.selfTestFailures).toBeUndefined();
  });

  it("records the pin, the observed values and the four data hashes; records are deterministic", () => {
    const runtime = pinnedRuntime(referenceSegmenter("REV47"));
    const a = env(runtime).record;
    const b = env(runtime).record;
    expect(a).toEqual(b);
    expect(SegmentationRecord.parse(a)).toEqual(a);
    expect(a).toMatchObject({
      standard: "UAX29_EXTENDED_GRAPHEME_CLUSTERS",
      standardRevision: "47",
      implementation: "ECMASCRIPT_INTL_SEGMENTER",
      requestedLocale: "en",
      pinned: {
        nodeVersion: "v24.23.0",
        icuVersion: "78.3",
        unicodeVersion: "17.0",
        probeSet: { id: "risewise.grapheme.context-probes", version: "1" },
        selfTest: { id: "risewise.grapheme.self-test", version: "1" },
        differentialCorpus: { id: "risewise.grapheme.differential-corpus", version: "1" },
      },
    });
    expect(Object.keys(a.conformanceDataSha256)).toEqual([
      "auxiliary/GraphemeBreakTest.txt",
      "auxiliary/GraphemeBreakProperty.txt",
      "DerivedCoreProperties.txt",
      "emoji/emoji-data.txt",
    ]);
  });

  it("rejects inconsistent records", () => {
    const ok = env(pinnedRuntime(referenceSegmenter("REV47"))).record;
    expect(() => SegmentationRecord.parse({ ...ok, environment: "SELF_TEST_FAILED" })).toThrow();
    expect(() => SegmentationRecord.parse({ ...ok, selfTestFailures: ["S2"] })).toThrow();
    expect(() => SegmentationRecord.parse({ ...ok, requestedLocale: "und" })).toThrow();
    expect(() =>
      SegmentationRecord.parse({ ...ok, pinned: { ...ok.pinned, unicodeVersion: "18.0" } }),
    ).toThrow();
  });

  it("production: Intl.Segmenter on the pinned Node.js 24.23.0 runtime is MATCHED with locale en", () => {
    const e = env(intlGraphemeRuntime());
    expect(process.version).toBe(GRAPHEME_PIN.nodeVersion);
    expect(e.record).toMatchObject({
      environment: "MATCHED",
      resolvedLocale: { status: "REPORTED", value: "en" },
      observed: {
        nodeVersion: "v24.23.0",
        icuVersion: { status: "REPORTED", value: "78.3" },
        unicodeVersion: { status: "REPORTED", value: "17.0" },
      },
    });
  });
});
