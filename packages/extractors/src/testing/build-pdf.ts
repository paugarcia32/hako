import { deflateSync } from "node:zlib";

export type FixturePage =
  | { text: string }
  | { image: { width: number; height: number; rgb: Uint8Array } };

// A small PDF for tests: text pages use Helvetica, image pages embed raw RGB pixels (a scan).
export function buildPdf(pages: FixturePage[], title?: string): Uint8Array<ArrayBuffer> {
  const objects: Buffer[] = [];
  const add = (body: string | Buffer): number => {
    objects.push(typeof body === "string" ? Buffer.from(body, "latin1") : body);
    return objects.length;
  };
  const catalog = add("");
  const pagesObj = add("");
  const font = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const kids: number[] = [];

  for (const page of pages) {
    let resources = `/Font << /F1 ${font} 0 R >>`;
    let content: string;
    if ("text" in page) {
      content = `BT /F1 24 Tf 72 700 Td (${page.text}) Tj ET`;
    } else {
      const { width, height, rgb } = page.image;
      const data = deflateSync(Buffer.from(rgb));
      const image = add(
        Buffer.concat([
          Buffer.from(
            `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ${data.length} >>\nstream\n`,
            "latin1",
          ),
          data,
          Buffer.from("\nendstream", "latin1"),
        ]),
      );
      resources += ` /XObject << /Im1 ${image} 0 R >>`;
      // Full page width, aspect ratio kept, centred vertically.
      const drawnHeight = (612 * height) / width;
      content = `q 612 0 0 ${drawnHeight.toFixed(2)} 0 ${((792 - drawnHeight) / 2).toFixed(2)} cm /Im1 Do Q`;
    }
    const stream = add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    kids.push(
      add(
        `<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 612 792] /Resources << ${resources} >> /Contents ${stream} 0 R >>`,
      ),
    );
  }

  objects[catalog - 1] = Buffer.from(`<< /Type /Catalog /Pages ${pagesObj} 0 R >>`, "latin1");
  objects[pagesObj - 1] = Buffer.from(
    `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`,
    "latin1",
  );
  let info = 0;
  if (title) info = add(`<< /Title (${title}) >>`);

  const parts: Buffer[] = [Buffer.from("%PDF-1.4\n", "latin1")];
  let offset = parts[0]?.length ?? 0;
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    const head = Buffer.from(`${i + 1} 0 obj\n`, "latin1");
    const tail = Buffer.from("\nendobj\n", "latin1");
    offsets.push(offset);
    parts.push(head, body, tail);
    offset += head.length + body.length + tail.length;
  });
  const xrefOffset = offset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) xref += `${String(o).padStart(10, "0")} 00000 n \n`;
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R${info ? ` /Info ${info} 0 R` : ""} >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  parts.push(Buffer.from(xref + trailer, "latin1"));
  return new Uint8Array(Buffer.concat(parts)) as Uint8Array<ArrayBuffer>;
}
