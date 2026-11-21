import sharp from "sharp";

// Tesseract reads PNG reliably (and only the first frame of an animation); anything else is
// converted first.
export async function imageToPng(bytes: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await sharp(bytes).png().toBuffer());
}
