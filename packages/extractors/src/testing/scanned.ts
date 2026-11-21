import { createCanvas } from "@napi-rs/canvas";
import sharp from "sharp";

const width = 900;
const height = 300;

function draw(words: string) {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#000000";
  context.font = "56px sans-serif";
  context.fillText(words, 40, 160);
  return context.getImageData(0, 0, width, height).data;
}

// A page with no text layer: the words exist only as pixels, as in a scan (RGB, for buildPdf).
export function scannedPageImage(words: string): {
  width: number;
  height: number;
  rgb: Uint8Array;
} {
  const rgba = draw(words);
  const rgb = new Uint8Array((rgba.length / 4) * 3);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
    rgb[j] = rgba[i] ?? 0;
    rgb[j + 1] = rgba[i + 1] ?? 0;
    rgb[j + 2] = rgba[i + 2] ?? 0;
  }
  return { width, height, rgb };
}

// The same words as a PNG file, for image uploads.
export async function pngWithText(words: string): Promise<Uint8Array> {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#000000";
  context.font = "56px sans-serif";
  context.fillText(words, 40, 160);
  return new Uint8Array(await sharp(canvas.toBuffer("image/png")).png().toBuffer());
}
