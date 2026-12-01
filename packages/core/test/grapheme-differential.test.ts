import { describe, expect, it } from "vitest";
import {
  boundaryClassifier,
  codePointBoundaries,
  determineGraphemeEnvironment,
  type GraphemeSegmenter,
  intlGraphemeRuntime,
} from "../src/grapheme.js";
import {
  closedForm,
  differentialCorpus,
  unicode17Properties,
  type Verdict,
} from "./grapheme-support.js";

/*
 * `risewise.grapheme.differential-corpus@1` (ADR-0045 §2.6): the production
 * probe classification, the closed form and brute force must agree with zero
 * disagreements. Brute force is evidence over this finite space only; the
 * completeness proof (ADR-0045 §2.3) covers UAX #29 revisions 43, 45 and 47.
 */

const cps = (s: string) => [...s].map((c) => c.codePointAt(0) ?? -1);

function bruteForce(
  segmenter: GraphemeSegmenter,
  passage: string,
  k: number,
  prefixes: readonly string[],
  suffixes: readonly string[],
): Verdict {
  const results = new Set<boolean>();
  for (const x of prefixes) {
    results.add(codePointBoundaries(segmenter, x + passage).includes([...x].length + k));
  }
  for (const y of suffixes) results.add(codePointBoundaries(segmenter, passage + y).includes(k));
  if (results.size === 2) return "CONTEXT_DEPENDENT";
  return results.has(true) ? "ESTABLISHED_BOUNDARY" : "ESTABLISHED_SPLIT";
}

describe("differential corpus (risewise.grapheme.differential-corpus@1)", () => {
  const corpus = differentialCorpus();

  it("is the approved deterministic corpus", () => {
    expect(
      corpus.representatives.map((c) => c.toString(16).toUpperCase().padStart(4, "0")),
    ).toEqual([
      "0000",
      "000A",
      "000D",
      "0020",
      "00A9",
      "0300",
      "0600",
      "0903",
      "0915",
      "094D",
      "1100",
      "1160",
      "11A8",
      "200C",
      "200D",
      "AC00",
      "AC01",
      "1F1E6",
    ]);
    expect(corpus.passages).toHaveLength(1148);
    expect(corpus.passages.reduce((n, p) => n + [...p].length + 1, 0)).toBe(3989);
    expect(corpus.prefixes).toHaveLength(378);
    expect(corpus.suffixes).toHaveLength(343);
    expect(differentialCorpus()).toEqual(corpus);
  });

  it("closed form, nine-probe classification and brute force agree everywhere, with the approved counts", () => {
    const env = determineGraphemeEnvironment(intlGraphemeRuntime());
    const segmenter = env.segmenter;
    if (segmenter === undefined) throw new Error(`environment ${env.record.environment}`);
    const p = unicode17Properties();
    const tally: Record<Verdict, number> = {
      ESTABLISHED_BOUNDARY: 0,
      ESTABLISHED_SPLIT: 0,
      CONTEXT_DEPENDENT: 0,
    };
    const disagreements: string[] = [];
    for (const passage of corpus.passages) {
      const classify = boundaryClassifier(segmenter, passage);
      const points = cps(passage);
      for (let k = 0; k <= points.length; k++) {
        const probe = classify(k);
        const closed = closedForm(points, k, p);
        const brute = bruteForce(segmenter, passage, k, corpus.prefixes, corpus.suffixes);
        tally[brute]++;
        if (probe !== brute || closed !== brute) {
          disagreements.push(
            `${points.map((c) => c.toString(16)).join(" ")} @${k}: probe ${probe} closed ${closed} brute ${brute}`,
          );
        }
      }
    }
    expect(disagreements).toEqual([]);
    expect(tally).toEqual({
      ESTABLISHED_BOUNDARY: 1074,
      ESTABLISHED_SPLIT: 793,
      CONTEXT_DEPENDENT: 2122,
    });
  }, 600_000);
});
