/*
 * Synthetic PDF builder for tests. It writes a minimal, valid PDF whose single
 * font has a ToUnicode CMap mapping one-byte codes to arbitrary Unicode
 * sequences. Glyph shapes are irrelevant: only the text layer is under test.
 * No real source text and no font files are used.
 */

/** Builds a string from code points, so tests never depend on invisible literal characters. */
export const cp = (...codePoints: number[]): string => String.fromCodePoint(...codePoints);

export interface SyntheticPage {
  /** Each line is a list of units; each unit becomes one glyph mapped to that Unicode sequence. */
  readonly lines?: readonly (readonly string[])[];
  readonly image?: boolean;
  /** Draw the text in rendering mode 3 (invisible), as OCR layers usually are. */
  readonly invisibleText?: boolean;
}

function utf16Hex(text: string): string {
  let hex = "";
  for (let i = 0; i < text.length; i++) hex += text.charCodeAt(i).toString(16).padStart(4, "0");
  return hex.toUpperCase();
}

export function buildPdf(pages: readonly SyntheticPage[]): Uint8Array {
  const codes = new Map<string, number>();
  for (const page of pages) {
    for (const line of page.lines ?? [])
      for (const unit of line) if (!codes.has(unit)) codes.set(unit, codes.size + 1);
  }
  if (codes.size > 254) throw new Error("too many distinct units for a one-byte font");
  const byteHex = (n: number) => n.toString(16).padStart(2, "0").toUpperCase();
  const bfchar = [...codes]
    .map(([unit, code]) => `<${byteHex(code)}> <${utf16Hex(unit)}>`)
    .join("\n");
  const cmap = [
    "/CIDInit /ProcSet findresource begin",
    "12 dict begin",
    "begincmap",
    "/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def",
    "/CMapName /Adobe-Identity-UCS def",
    "/CMapType 2 def",
    "1 begincodespacerange",
    "<00> <FF>",
    "endcodespacerange",
    `${codes.size} beginbfchar`,
    bfchar,
    "endbfchar",
    "endcmap",
    "CMapName currentdict /CMap defineresource pop",
    "end",
    "end",
  ].join("\n");

  const objects: string[] = [];
  const add = (body: string) => objects.push(body);
  add(""); // 1 catalog
  add(""); // 2 pages
  add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /ToUnicode 4 0 R >>"); // 3
  add(`<< /Length ${cmap.length} >>\nstream\n${cmap}\nendstream`); // 4
  add(
    `<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceGray /BitsPerComponent 8 /Length 1 >>\nstream\n${String.fromCharCode(0x80)}\nendstream`,
  ); // 5
  const kids: number[] = [];
  for (const page of pages) {
    let content = "";
    const lines = page.lines ?? [];
    if (lines.length > 0) {
      content += `BT /F1 12 Tf ${page.invisibleText ? "3 Tr " : ""}72 720 Td 14 TL\n`;
      lines.forEach((line, i) => {
        const hex = line.map((unit) => byteHex(codes.get(unit) ?? 0)).join("");
        content += `${i > 0 ? "T* " : ""}<${hex}> Tj\n`;
      });
      content += "ET\n";
    }
    if (page.image) content += "q 100 0 0 100 72 72 cm /Im1 Do Q\n";
    add(`<< /Length ${content.length} >>\nstream\n${content}endstream`);
    const contentRef = objects.length;
    add(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> /XObject << /Im1 5 0 R >> >> /Contents ${contentRef} 0 R >>`,
    );
    kids.push(objects.length);
  }
  objects[0] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`;

  let out = `%PDF-1.7\n%${String.fromCharCode(0xe2, 0xe3, 0xcf, 0xd3)}\n`;
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  // Every character above is < 0x100, so latin1 gives one byte per character and the offsets are byte offsets.
  return new Uint8Array(Buffer.from(out, "latin1"));
}
