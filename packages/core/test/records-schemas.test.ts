import { describe, expect, it } from "vitest";
import { passageContentHash } from "../src/hashing.js";
import { AvailabilityRecord, VerificationRecord } from "../src/records.js";
import { Acquisition, CitationScheme, Passage, PassageLocus, Work } from "../src/source-chain.js";
import { id } from "./fixtures.js";

const hash = passageContentHash("bytes");

describe("Work", () => {
  it("accepts an extension-declared work kind with optional extension fields", () => {
    expect(Work.safeParse({ id: id(1), workKind: "COMMENTARY" }).success).toBe(true);
    expect(
      Work.safeParse({
        id: id(1),
        workKind: "PRIMARY_TEXT",
        extensionFields: { "vedic-sanskrit": { shakha: "x" } },
      }).success,
    ).toBe(true);
  });

  it("rejects a missing or empty work kind", () => {
    expect(Work.safeParse({ id: id(1) }).success).toBe(false);
    expect(Work.safeParse({ id: id(1), workKind: "" }).success).toBe(false);
  });

  it("does not model a title yet (DR-081)", () => {
    expect(Work.safeParse({ id: id(1), workKind: "COMMENTARY", title: "T" }).success).toBe(false);
  });
});

describe("Acquisition and Manifest", () => {
  const acquisition = (files: unknown[]) => ({
    id: id(1),
    method: "USER_UPLOAD",
    acquiredAt: "2026-11-28T00:00:00Z",
    agentId: id(2),
    manifest: { files },
  });

  it("records the provider on the Acquisition, and it may be absent (e.g. a user upload)", () => {
    const files = [{ path: "ts.pdf", sizeBytes: 10, sha256: hash }];
    expect(Acquisition.safeParse({ ...acquisition(files), providerAgentId: id(3) }).success).toBe(
      true,
    );
    expect(Acquisition.safeParse(acquisition(files)).success).toBe(true);
    expect(
      Acquisition.safeParse({ ...acquisition(files), providerAgentId: "provider" }).success,
    ).toBe(false);
  });

  it("records hashed acquired files", () => {
    expect(
      Acquisition.safeParse(acquisition([{ path: "ts.pdf", sizeBytes: 10, sha256: hash }])).success,
    ).toBe(true);
  });

  it("rejects an empty manifest, a missing hash and an unknown method", () => {
    expect(Acquisition.safeParse(acquisition([])).success).toBe(false);
    expect(Acquisition.safeParse(acquisition([{ path: "ts.pdf", sizeBytes: 10 }])).success).toBe(
      false,
    );
    expect(
      Acquisition.safeParse({
        ...acquisition([{ path: "a", sizeBytes: 1, sha256: hash }]),
        method: "SCRAPE",
      }).success,
    ).toBe(false);
  });
});

describe("CitationScheme and PassageLocus", () => {
  it("accepts only WORK and EDITION scopes", () => {
    const scheme = { id: id(1), key: "k", version: "1", extensionId: "general" };
    expect(CitationScheme.safeParse({ ...scheme, scope: "WORK" }).success).toBe(true);
    expect(CitationScheme.safeParse({ ...scheme, scope: "SOURCE" }).success).toBe(false);
  });

  it("accepts the four mapping types with an optional valid span", () => {
    for (const mappingType of ["EXACT", "PARTIAL", "SPLIT", "MERGED"]) {
      expect(
        PassageLocus.safeParse({ passageId: id(1), locusId: id(2), mappingType }).success,
      ).toBe(true);
    }
    expect(
      PassageLocus.safeParse({
        passageId: id(1),
        locusId: id(2),
        mappingType: "PARTIAL",
        span: { start: 0, end: 4 },
      }).success,
    ).toBe(true);
  });

  it("rejects other mapping types and inverted spans", () => {
    expect(
      PassageLocus.safeParse({ passageId: id(1), locusId: id(2), mappingType: "APPROXIMATE" })
        .success,
    ).toBe(false);
    expect(
      PassageLocus.safeParse({
        passageId: id(1),
        locusId: id(2),
        mappingType: "PARTIAL",
        span: { start: 4, end: 1 },
      }).success,
    ).toBe(false);
  });
});

describe("Passage normalisations and accent profile", () => {
  const passage = (extra: Record<string, unknown>) => ({
    id: id(1),
    snapshotId: id(2),
    text: { contentState: "STORED", original: "abc", contentHash: passageContentHash("abc") },
    ...extra,
  });

  it("keeps normalisations as separate, versioned fields beside the unchanged original", () => {
    const parsed = Passage.parse(
      passage({ normalisations: [{ profileId: "search", profileVersion: "1", text: "ABC" }] }),
    );
    expect(parsed.text.contentState === "STORED" && parsed.text.original).toBe("abc");
    expect(parsed.normalisations).toHaveLength(1);
    expect(
      Passage.safeParse(passage({ normalisations: [{ profileId: "search", text: "ABC" }] }))
        .success,
    ).toBe(false);
  });

  it("accepts accented true, false or unknown, and nothing else", () => {
    for (const accented of [true, false, "unknown"]) {
      expect(
        Passage.safeParse(passage({ accentProfile: { accented, verified: false } })).success,
      ).toBe(true);
    }
    expect(
      Passage.safeParse(passage({ accentProfile: { accented: "partly", verified: false } }))
        .success,
    ).toBe(false);
  });
});

describe("VerificationRecord and AvailabilityRecord stay separate", () => {
  const verification = {
    id: id(1),
    target: { type: "Passage", id: id(2) },
    checkType: "INTEGRITY_HASH",
    method: "AUTOMATED_RULE",
    ruleId: "integrity-hash",
    ruleVersion: "1",
    result: "PASS",
    verifierAgentId: id(3),
    timestamp: "2026-11-28T00:00:00Z",
  };

  it("accepts a source-fidelity check and rejects claim statuses as results", () => {
    expect(VerificationRecord.safeParse(verification).success).toBe(true);
    expect(VerificationRecord.safeParse({ ...verification, result: "SUPPORTED" }).success).toBe(
      false,
    );
    expect(VerificationRecord.safeParse({ ...verification, checkType: "TRUTH" }).success).toBe(
      false,
    );
  });

  it("records holding, origin, coverage and reasons without rights or quality fields", () => {
    const availability = {
      id: id(1),
      subject: { type: "Work", id: id(2) },
      holding: "IMAGE_ONLY",
      coverage: { missing: [{ range: "volumes 6-7", reason: "NOT_PUBLISHED" }] },
    };
    expect(AvailabilityRecord.safeParse(availability).success).toBe(true);
    expect(
      AvailabilityRecord.safeParse({ ...availability, accessClass: "REDISTRIBUTABLE" }).success,
    ).toBe(false);
    expect(AvailabilityRecord.safeParse({ ...availability, holding: "OCR_TEXT" }).success).toBe(
      false,
    );
  });
});
