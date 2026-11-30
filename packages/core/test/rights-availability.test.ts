import { describe, expect, it } from "vitest";
import { deriveDisplayLabel } from "../src/availability.js";
import { passageContentHash } from "../src/hashing.js";
import { LicenceRecord } from "../src/records.js";
import { combineEffectiveTerms, unpermittedUses } from "../src/rights.js";
import { id } from "./fixtures.js";

const evidence = [
  {
    reference: "catalogue page",
    capturedHash: passageContentHash("page"),
    capturedAt: "2026-11-28T00:00:00Z",
  },
];
const permitted = { value: "PERMITTED", evidence } as const;

function licence(overrides: Record<string, unknown>) {
  return LicenceRecord.parse({
    id: id(1),
    attachedTo: { type: "Source", id: id(2) },
    licenceId: "CUSTOM",
    rightsHolder: "UNKNOWN",
    scope: "DIGITAL_REPRESENTATION",
    terms: {},
    acquisitionMethod: "PUBLIC_DOWNLOAD",
    verificationStatus: "PROVIDER_STATED",
    effectiveFrom: "2026-11-28T00:00:00Z",
    ...overrides,
  });
}

describe("effective rights (ADR-0012)", () => {
  it("treats every use as UNKNOWN when no licence evidence exists", () => {
    const { terms } = combineEffectiveTerms([]);
    expect(Object.values(terms).every((v) => v === "UNKNOWN")).toBe(true);
  });

  it("treats uses a licence does not mention as UNKNOWN, never PERMITTED", () => {
    const { terms } = combineEffectiveTerms([licence({ terms: { STORE: permitted } })]);
    expect(terms.STORE).toBe("PERMITTED");
    expect(terms.REDISTRIBUTE).toBe("UNKNOWN");
  });

  it("takes the most restrictive value across the chain and unions conditions", () => {
    const work = licence({
      scope: "UNDERLYING_WORK",
      terms: { STORE: permitted, COMMERCIAL_USE: permitted },
      conditions: ["ATTRIBUTION"],
    });
    const source = licence({
      terms: { STORE: permitted, COMMERCIAL_USE: { value: "PROHIBITED", evidence } },
      conditions: ["NON_COMMERCIAL", "ATTRIBUTION"],
    });
    const { terms, conditions } = combineEffectiveTerms([work, source]);
    expect(terms.STORE).toBe("PERMITTED");
    expect(terms.COMMERCIAL_USE).toBe("PROHIBITED");
    expect(conditions).toEqual(["ATTRIBUTION", "NON_COMMERCIAL"]);
  });

  it("lets a disclosed upstream link with no documented terms contribute UNKNOWN for every use", () => {
    // Pattern of source-model example 02: a downstream grant broader than its upstream chain.
    const allPermitted = Object.fromEntries(
      [
        "STORE",
        "DISPLAY_FULL",
        "DISPLAY_EXCERPT",
        "REDISTRIBUTE",
        "DERIVE",
        "COMMERCIAL_USE",
        "EXTERNAL_PROCESSING",
      ].map((u) => [u, permitted]),
    );
    const record = licence({
      terms: allPermitted,
      conditions: ["ATTRIBUTION", "SHARE_ALIKE"],
      upstreamConstraints: [
        {
          link: "upstream provider",
          terms: { COMMERCIAL_USE: { value: "PROHIBITED", evidence } },
          conditions: ["NON_COMMERCIAL"],
        },
        { link: "data entry, terms undocumented" },
      ],
    });
    const effective = combineEffectiveTerms([record]);
    expect(effective.terms.COMMERCIAL_USE).toBe("PROHIBITED");
    expect(effective.terms.REDISTRIBUTE).toBe("UNKNOWN");
    expect(effective.terms.STORE).toBe("UNKNOWN");
    expect(effective.conditions).toEqual(["ATTRIBUTION", "NON_COMMERCIAL", "SHARE_ALIKE"]);
    expect(unpermittedUses(effective, ["STORE", "COMMERCIAL_USE"])).toEqual([
      "STORE",
      "COMMERCIAL_USE",
    ]);
  });
});

describe("availability display labels (ADR-0007)", () => {
  it("applies the rules in order, first match wins", () => {
    expect(
      deriveDisplayLabel({
        accessClass: "LICENCE_PENDING",
        holding: "NONE",
        userHasImported: false,
      }).label,
    ).toBe("LICENCE_PENDING");
    expect(
      deriveDisplayLabel({
        accessClass: "REDISTRIBUTABLE",
        holding: "NONE",
        userHasImported: false,
        reasons: ["NOT_PUBLISHED"],
      }),
    ).toEqual({
      label: "NOT_AVAILABLE",
      reasons: ["NOT_PUBLISHED"],
    });
    expect(
      deriveDisplayLabel({
        accessClass: "UNAVAILABLE",
        holding: "FULL_TEXT",
        userHasImported: false,
      }).label,
    ).toBe("NOT_AVAILABLE");
    expect(
      deriveDisplayLabel({
        accessClass: "REDISTRIBUTABLE",
        holding: "METADATA_ONLY",
        userHasImported: false,
      }).label,
    ).toBe("REFERENCE_ONLY");
    expect(
      deriveDisplayLabel({
        accessClass: "USER_IMPORT_ONLY",
        holding: "FULL_TEXT",
        userHasImported: false,
      }).label,
    ).toBe("IMPORT_REQUIRED");
    expect(
      deriveDisplayLabel({
        accessClass: "USER_IMPORT_ONLY",
        holding: "FULL_TEXT",
        userHasImported: true,
      }).label,
    ).toBe("AVAILABLE");
    expect(
      deriveDisplayLabel({
        accessClass: "INTERNAL_USE_ONLY",
        holding: "IMAGE_ONLY",
        userHasImported: false,
      }).label,
    ).toBe("SCAN_ONLY");
    expect(
      deriveDisplayLabel({
        accessClass: "REDISTRIBUTABLE",
        holding: "PARTIAL_TEXT",
        userHasImported: false,
      }).label,
    ).toBe("PARTIAL");
    expect(
      deriveDisplayLabel({
        accessClass: "REDISTRIBUTABLE",
        holding: "FULL_TEXT",
        userHasImported: false,
      }).label,
    ).toBe("AVAILABLE");
  });
});
