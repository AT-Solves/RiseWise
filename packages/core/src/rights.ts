import { type LicenceRecord, type LicenceTerms, RightsUse, type TermValue } from "./records.js";

/*
 * Rights determination over the whole rights chain (ADR-0012, source-model.md §7.1).
 * RiseWise conservative product policy, not legal advice.
 *
 * Implemented: combining term values per use, most restrictive first
 * (PROHIBITED > UNKNOWN > PERMITTED), with unmentioned uses and undocumented
 * upstream links contributing UNKNOWN, and conditions unioned.
 *
 * Not implemented, because the rules are undecided:
 * - which uses each use context requires, and the resulting access class
 *   and RightsDecision (OQ-L01, OQ-L15);
 * - what counts as a reviewed licence record (DR-032, OQ-L04).
 * Callers pass only the current revision of each applicable record
 * (Work, Edition, Source and any annotation-dataset level).
 */

const RESTRICTIVENESS: Record<TermValue, number> = { PERMITTED: 0, UNKNOWN: 1, PROHIBITED: 2 };

function moreRestrictive(a: TermValue, b: TermValue): TermValue {
  return RESTRICTIVENESS[a] >= RESTRICTIVENESS[b] ? a : b;
}

function termFor(terms: LicenceTerms, use: RightsUse): TermValue {
  return terms[use]?.value ?? "UNKNOWN";
}

export interface EffectiveTerms {
  readonly terms: Readonly<Record<RightsUse, TermValue>>;
  readonly conditions: readonly string[];
}

/** Combines every applicable licence record and upstream link into effective terms per use. */
export function combineEffectiveTerms(records: readonly LicenceRecord[]): EffectiveTerms {
  const terms = {} as Record<RightsUse, TermValue>;
  for (const use of RightsUse.options) {
    // With no evidence at all, nothing is permitted.
    let value: TermValue = records.length === 0 ? "UNKNOWN" : "PERMITTED";
    for (const record of records) {
      value = moreRestrictive(value, termFor(record.terms, use));
      for (const link of record.upstreamConstraints) {
        value = moreRestrictive(value, termFor(link.terms, use));
      }
    }
    terms[use] = value;
  }
  const conditions = new Set<string>();
  for (const record of records) {
    for (const c of record.conditions) conditions.add(c);
    for (const link of record.upstreamConstraints)
      for (const c of link.conditions) conditions.add(c);
  }
  return { terms, conditions: [...conditions].sort() };
}

/** The required uses that are not PERMITTED. Which uses a context requires is decided elsewhere (OQ-L15). */
export function unpermittedUses(
  effective: EffectiveTerms,
  requiredUses: readonly RightsUse[],
): RightsUse[] {
  return requiredUses.filter((use) => effective.terms[use] !== "PERMITTED");
}
