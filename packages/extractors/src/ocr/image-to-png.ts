import sharp from "sharp";

// Tesseract reads only the first frame of an animation, and PNG reliably; anything else is converted first.
export async function imageToPng(bytes: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await sharp(bytes).png().toBuffer());
}
