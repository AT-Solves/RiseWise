import { describe, expect, it } from "vitest";
import { z } from "zod";

// Toolchain check only: proves that TypeScript, Zod and Vitest work together.
// It defines no RiseWise domain model.
describe("M0 toolchain", () => {
  const sample = z.object({ label: z.string().min(1), count: z.number().int().nonnegative() });

  it("accepts a valid value and infers its type", () => {
    const parsed: z.infer<typeof sample> = sample.parse({ label: "ok", count: 2 });
    expect(parsed).toEqual({ label: "ok", count: 2 });
  });

  it("rejects an invalid value", () => {
    const result = sample.safeParse({ label: "", count: -1 });
    expect(result.success).toBe(false);
  });

  it("preserves Unicode text with combining marks unchanged", () => {
    // Synthetic Devanagari letters with Vedic accent marks; not a quotation from any source.
    const text = "क॒ख॑ग";
    expect(z.string().parse(text)).toBe(text);
  });
});
