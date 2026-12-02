import { describe, expect, it } from "vitest";
import { passageContentHash } from "../src/hashing.js";
import { Sha256Hex, Ulid } from "../src/primitives.js";
import { LicenceRecord, LicenceTerm, ProvenanceRecord } from "../src/records.js";
import { Relation } from "../src/relation.js";
import {
  Agent,
  CitationScheme,
  checkLocusScope,
  checkSnapshotPassages,
  Edition,
  Locus,
  Passage,
  Source,
  SourceSnapshot,
  verifyPassageIntegrity,
} from "../src/source-chain.js";
import { id, snapshotContext, storedPassage } from "./fixtures.js";

const evidence = {
  reference: "https://example.org/licence",
  capturedHash: passageContentHash("licence text"),
  capturedAt: "2026-11-28T00:00:00Z",
};

describe("identifiers and hashes", () => {
  it("accepts ULIDs and rejects other identifiers", () => {
    expect(Ulid.safeParse("01JD0000000000000000000001").success).toBe(true);
    expect(Ulid.safeParse("ts.kpa:1.1.1").success).toBe(false);
    expect(Ulid.safeParse("01JD000000000000000000000I").success).toBe(false);
  });

  it("accepts only lowercase hexadecimal SHA-256 digests", () => {
    expect(Sha256Hex.safeParse("A".repeat(64)).success).toBe(false);
    expect(Sha256Hex.safeParse("a".repeat(63)).success).toBe(false);
  });
});

describe("Passage", () => {
  const snap = id(1);

  it("preserves the original text exactly, including accents and mark order", () => {
    const original = "क\u0952ख\u0951ग  \u0951\u0952\r\n";
    const p = storedPassage(id(2), snap, original);
    expect(p.text.contentState === "STORED" && p.text.original).toBe(original);
    expect(verifyPassageIntegrity(p)).toEqual({ ok: true });
  });

  it("rejects stored text with unpaired surrogates", () => {
    const result = Passage.safeParse({
      id: id(2),
      snapshotId: snap,
      text: { contentState: "STORED", original: "a\uD800", contentHash: "a".repeat(64) },
    });
    expect(result.success).toBe(false);
  });

  it("allows hash-only and withheld passages without text, and never with text", () => {
    const hashOnly = { contentState: "HASH_ONLY", contentHash: passageContentHash("x") };
    expect(Passage.safeParse({ id: id(2), snapshotId: snap, text: hashOnly }).success).toBe(true);
    expect(
      Passage.safeParse({ id: id(2), snapshotId: snap, text: { ...hashOnly, original: "x" } })
        .success,
    ).toBe(false);
    const withheld = Passage.parse({
      id: id(3),
      snapshotId: snap,
      text: { contentState: "WITHHELD", contentHash: passageContentHash("y") },
    });
    expect(verifyPassageIntegrity(withheld).ok).toBe(false);
  });

  it("detects stored text that no longer matches its contentHash", () => {
    const p = Passage.parse({
      id: id(2),
      snapshotId: snap,
      text: {
        contentState: "STORED",
        original: "changed",
        contentHash: passageContentHash("original"),
      },
    });
    expect(verifyPassageIntegrity(p)).toEqual({
      ok: false,
      reason: "stored original does not match contentHash",
    });
  });
});

describe("Source and SourceSnapshot", () => {
  it("requires exactly one of edition or work", () => {
    const base = { id: id(1), kind: "DIGITAL_TEXT", layer: "SAMHITA_PATHA" };
    expect(Source.safeParse({ ...base, editionId: id(2) }).success).toBe(true);
    expect(Source.safeParse({ ...base, workId: id(3) }).success).toBe(true);
    expect(Source.safeParse(base).success).toBe(false);
    expect(Source.safeParse({ ...base, editionId: id(2), workId: id(3) }).success).toBe(false);
  });

  it("rejects ROOT_TEXT as a layer type (ADR-0020)", () => {
    expect(
      Source.safeParse({ id: id(1), editionId: id(2), kind: "DIGITAL_TEXT", layer: "ROOT_TEXT" })
        .success,
    ).toBe(false);
  });

  it("rejects a passage order that repeats a Passage", () => {
    const result = SourceSnapshot.safeParse({
      id: id(1),
      sourceId: id(2),
      producedBy: { kind: "ACQUISITION", acquisitionId: id(3) },
      passageOrder: [id(4), id(4)],
    });
    expect(result.success).toBe(false);
  });

  it("checks that the declared order lists exactly the snapshot's Passages", () => {
    const snap = id(1);
    const p1 = storedPassage(id(10), snap, "a");
    const p2 = storedPassage(id(11), snap, "b");
    const ctx = snapshotContext(snap, [p1, p2]);
    expect(checkSnapshotPassages(ctx.snapshot, [p1, p2])).toEqual({ ok: true });
    expect(checkSnapshotPassages(ctx.snapshot, [p1]).ok).toBe(false);
    expect(
      checkSnapshotPassages(ctx.snapshot, [p1, p2, storedPassage(id(12), id(2), "c")]).ok,
    ).toBe(false);
  });
});

describe("Relation", () => {
  const rel = (predicate: string, fromType: string, toType: string) => ({
    id: id(1),
    predicate,
    from: { type: fromType, id: id(2) },
    to: { type: toType, id: id(3) },
    provenanceRecordId: id(4),
  });

  it("accepts a predicate with valid endpoint types", () => {
    expect(Relation.safeParse(rel("TRANSLATION_OF", "Work", "Work")).success).toBe(true);
    expect(Relation.safeParse(rel("ALIGNS_WITH", "Passage", "Passage")).success).toBe(true);
  });

  it("rejects invalid endpoint types", () => {
    expect(Relation.safeParse(rel("COMMENTARY_ON", "Passage", "Work")).success).toBe(false);
    expect(Relation.safeParse(rel("CORRECTS", "SourceSnapshot", "Passage")).success).toBe(false);
  });

  it("does not accept the deferred constrained predicates", () => {
    expect(Relation.safeParse(rel("LOCUS_MAPS_TO", "Locus", "Locus")).success).toBe(false);
    expect(
      Relation.safeParse(rel("DESIGNATED_ROOT_TEXT_FOR", "SourceSnapshot", "Work")).success,
    ).toBe(false);
  });
});

describe("provenance and licence evidence", () => {
  const base = {
    id: id(1),
    entityRef: { type: "Source", id: id(2) },
    agent: { agentId: id(3) },
    startedAt: "2026-11-28T00:00:00Z",
    recordedBy: id(4),
  };

  it("requires captured evidence for an upstream claim", () => {
    expect(ProvenanceRecord.safeParse({ ...base, activity: "upstream-claim" }).success).toBe(false);
    expect(
      ProvenanceRecord.safeParse({ ...base, activity: "upstream-claim", evidenceRef: evidence })
        .success,
    ).toBe(true);
    expect(ProvenanceRecord.safeParse({ ...base, activity: "parse" }).success).toBe(true);
  });

  it("requires evidence for PERMITTED and PROHIBITED terms, but not for UNKNOWN", () => {
    expect(LicenceTerm.safeParse({ value: "PERMITTED" }).success).toBe(false);
    expect(LicenceTerm.safeParse({ value: "PROHIBITED", evidence: [evidence] }).success).toBe(true);
    expect(LicenceTerm.safeParse({ value: "UNKNOWN" }).success).toBe(true);
  });
});

describe("Edition (DR-081 D1)", () => {
  it("defines only id and workId and rejects unapproved metadata fields", () => {
    expect(Edition.safeParse({ id: id(1), workId: id(2) }).success).toBe(true);
    expect(Edition.safeParse({ id: id(1) }).success).toBe(false);
    for (const field of ["title", "editors", "publisher", "published", "years"]) {
      expect(Edition.safeParse({ id: id(1), workId: id(2), [field]: "x" }).success).toBe(false);
    }
  });
});

describe("SourceSnapshot origin (DR-081 D4)", () => {
  const base = { id: id(1), sourceId: id(2), passageOrder: [] };

  it("accepts a snapshot produced by an Acquisition", () => {
    expect(
      SourceSnapshot.safeParse({
        ...base,
        producedBy: { kind: "ACQUISITION", acquisitionId: id(3) },
      }).success,
    ).toBe(true);
  });

  it("rejects derived snapshots until the correction workflow is decided", () => {
    expect(
      SourceSnapshot.safeParse({
        ...base,
        producedBy: { kind: "DERIVATION", derivedFromSnapshotId: id(3) },
      }).success,
    ).toBe(false);
    expect(
      SourceSnapshot.safeParse({
        ...base,
        producedBy: { kind: "ACQUISITION", acquisitionId: id(3), correctsSnapshotId: id(4) },
      }).success,
    ).toBe(false);
    expect(SourceSnapshot.safeParse(base).success).toBe(false);
  });
});

describe("Locus scope target (DR-081 D3, ADR-0016)", () => {
  const scheme = (scope: "WORK" | "EDITION") =>
    CitationScheme.parse({
      id: id(1),
      key: "ts.kpa",
      version: "0.1",
      extensionId: "vedic-sanskrit",
      scope,
    });
  const locus = (type: string, schemeId = id(1)) =>
    Locus.parse({ id: id(2), schemeId, scopeTarget: { type, id: id(3) }, address: "1.1.1" });

  it("accepts a Work target for a WORK-scoped scheme and an Edition target for an EDITION-scoped scheme", () => {
    expect(checkLocusScope(locus("Work"), scheme("WORK"))).toEqual({ ok: true });
    expect(checkLocusScope(locus("Edition"), scheme("EDITION"))).toEqual({ ok: true });
  });

  it("rejects a target that does not match the scheme's scope", () => {
    expect(checkLocusScope(locus("Edition"), scheme("WORK")).ok).toBe(false);
    expect(checkLocusScope(locus("Work"), scheme("EDITION")).ok).toBe(false);
  });

  it("rejects a Locus checked against another scheme", () => {
    expect(checkLocusScope(locus("Work", id(9)), scheme("WORK")).ok).toBe(false);
  });

  it("accepts only Work or Edition as the target type", () => {
    for (const type of ["Source", "SourceSnapshot", "Passage"]) {
      expect(
        Locus.safeParse({
          id: id(2),
          schemeId: id(1),
          scopeTarget: { type, id: id(3) },
          address: "1",
        }).success,
      ).toBe(false);
    }
    expect(
      Locus.safeParse({ id: id(2), schemeId: id(1), scopeTargetId: id(3), address: "1" }).success,
    ).toBe(false);
  });
});

describe("core kind enumerations (DR-081 D5)", () => {
  it("accepts every approved Agent and Source kind", () => {
    for (const agentKind of ["PERSON", "ORGANISATION", "TOOL", "MODEL", "USER"]) {
      expect(Agent.safeParse({ id: id(1), agentKind, name: "n" }).success).toBe(true);
    }
    for (const kind of ["DIGITAL_TEXT", "SCAN", "PRINT_REFERENCE"]) {
      expect(Source.safeParse({ id: id(1), editionId: id(2), kind, layer: "L" }).success).toBe(
        true,
      );
    }
  });

  it("rejects unapproved and extension-namespaced kinds", () => {
    for (const agentKind of ["LLM", "person", "vedic-sanskrit:SCRIBE"]) {
      expect(Agent.safeParse({ id: id(1), agentKind, name: "n" }).success).toBe(false);
    }
    for (const kind of ["OCR_TEXT", "digital_text", "vedic-sanskrit:MANUSCRIPT"]) {
      expect(Source.safeParse({ id: id(1), editionId: id(2), kind, layer: "L" }).success).toBe(
        false,
      );
    }
  });
});

describe("licence scope (DR-081 D2)", () => {
  const record = (scope: string, attachedType: string) =>
    LicenceRecord.safeParse({
      id: id(1),
      attachedTo: { type: attachedType, id: id(2) },
      licenceId: "PUBLIC_DOMAIN",
      rightsHolder: "UNKNOWN",
      scope,
      terms: {},
      acquisitionMethod: "PUBLIC_DOWNLOAD",
      verificationStatus: "UNVERIFIED",
      effectiveFrom: "2026-11-28T00:00:00Z",
    });

  it("accepts the four approved scopes", () => {
    for (const scope of [
      "UNDERLYING_WORK",
      "EDITION_APPARATUS",
      "DIGITAL_REPRESENTATION",
      "ANNOTATION_LAYER",
    ]) {
      expect(record(scope, "Work").success).toBe(true);
    }
  });

  it("keeps scope independent of the attachment level", () => {
    expect(record("UNDERLYING_WORK", "Source").success).toBe(true);
    expect(record("DIGITAL_REPRESENTATION", "Edition").success).toBe(true);
  });

  it("rejects other scope values", () => {
    for (const scope of ["edition", "WORK", "PUBLIC"])
      expect(record(scope, "Work").success).toBe(false);
  });
});

describe("deferred Source fields (DR-081)", () => {
  const source = { id: id(1), editionId: id(2), kind: "DIGITAL_TEXT", layer: "SAMHITA_PATHA" };

  it("accepts a Source without provider or format", () => {
    expect(Source.safeParse(source).success).toBe(true);
  });

  it("rejects providerAgentId and format on a Source", () => {
    expect(Source.safeParse({ ...source, providerAgentId: id(3) }).success).toBe(false);
    expect(Source.safeParse({ ...source, format: "TEI" }).success).toBe(false);
  });
});

describe("Locus address", () => {
  const locus = { id: id(2), schemeId: id(1), scopeTarget: { type: "Work", id: id(3) } };

  it("keeps the address within the scheme exactly as given", () => {
    expect(Locus.parse({ ...locus, address: "1.1.1" }).address).toBe("1.1.1");
  });

  it("rejects an empty or missing address", () => {
    expect(Locus.safeParse({ ...locus, address: "" }).success).toBe(false);
    expect(Locus.safeParse(locus).success).toBe(false);
  });
});
