import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hashSourceText, passageContentHash, quotedTextHash } from "../src/hashing.js";
import { codePointLength, isWellFormedText, sliceCodePoints } from "../src/text.js";

const sha256OfBytes = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

describe("canonical source text hashing (ADR-0027)", () => {
  it("matches the standard SHA-256 test vectors", () => {
    expect(hashSourceText("")).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
    expect(hashSourceText("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("hashes the exact UTF-8 bytes of Devanagari text with Vedic accent marks", () => {
    const text = "क\u0952ख\u0951ग"; // synthetic sample, not a quotation
    expect(passageContentHash(text)).toBe(sha256OfBytes(new TextEncoder().encode(text)));
  });

  it("applies no Unicode normalisation", () => {
    const nfc = "é"; // é precomposed
    const nfd = "e\u0301"; // e + combining acute
    expect(hashSourceText(nfc)).not.toBe(hashSourceText(nfd));
  });

  it("keeps the order of combining marks as stored", () => {
    expect(hashSourceText("क\u0951\u0952")).not.toBe(hashSourceText("क\u0952\u0951"));
  });

  it("applies no line-ending conversion and keeps U+FEFF as content", () => {
    expect(hashSourceText("a\r\nb")).not.toBe(hashSourceText("a\nb"));
    expect(hashSourceText("\uFEFFabc")).not.toBe(hashSourceText("abc"));
    expect(hashSourceText("\uFEFFabc")).toBe(
      sha256OfBytes(Uint8Array.from([0xef, 0xbb, 0xbf, 0x61, 0x62, 0x63])),
    );
  });

  it("refuses text with unpaired surrogates instead of substituting U+FFFD (ADR-0021)", () => {
    expect(isWellFormedText("a\uD800b")).toBe(false);
    expect(() => hashSourceText("a\uD800b")).toThrow(RangeError);
  });
});

describe("DR-052 spans and quotedTextHash", () => {
  const original = "a𝔸क\u0952b"; // 𝔸 is one code point but two UTF-16 units

  it("counts Unicode scalar values, not UTF-16 units or bytes", () => {
    expect(codePointLength(original)).toBe(5);
    expect(sliceCodePoints(original, { start: 1, end: 2 })).toBe("𝔸");
    expect(sliceCodePoints(original, { start: 2, end: 4 })).toBe("क\u0952");
  });

  it("hashes exactly the spanned code points", () => {
    expect(quotedTextHash(original, { start: 1, end: 3 })).toBe(hashSourceText("𝔸क"));
  });

  it("rejects spans that do not fit the text", () => {
    expect(() => sliceCodePoints(original, { start: 4, end: 6 })).toThrow(RangeError);
  });
});
