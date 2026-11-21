import { createCanvas } from "@napi-rs/canvas";
import { afterAll, describe, expect, it } from "vitest";
import { openPdf } from "../files/open-pdf.js";
import { buildPdf } from "../testing/build-pdf.js";
import { createOcrEngine } from "./create-ocr-engine.js";

// A page with no text layer: the words exist only as pixels, as in a scan.
function scannedWords(words: string): { width: number; height: number; rgb: Uint8Array } {
  const width = 900;
  const height = 300;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#000000";
  ctx.font = "56px sans-serif";
  ctx.fillText(words, 40, 160);
  const rgba = ctx.getImageData(0, 0, width, height).data;
  const rgb = new Uint8Array((rgba.length / 4) * 3);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
    rgb[j] = rgba[i] ?? 0;
    rgb[j + 1] = rgba[i + 1] ?? 0;
    rgb[j + 2] = rgba[i + 2] ?? 0;
  }
  return { width, height, rgb };
}

describe("OCR of a scanned PDF page", () => {
  const engine = createOcrEngine({ langs: ["eng"] });
  afterAll(() => engine.close());

  it("renders the page and reads the words in it", async () => {
    const pdf = buildPdf([{ image: scannedWords("SCAN TEST") }]);
    const doc = await openPdf(pdf);
    const png = await doc.renderPage(1, { dpi: 150, timeoutMs: 30_000 });
    await doc.destroy();
    const text = await engine.recognize(png);
    expect(text.replace(/\s+/g, " ").toUpperCase()).toContain("SCAN TEST");
  }, 120_000);
});
