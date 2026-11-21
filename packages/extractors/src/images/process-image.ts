import { createHash } from "node:crypto";
import { ValidationError } from "@hako/errors";
import sharp, { type Metadata } from "sharp";
import { assertMaxBytes } from "../limits/assert-max-bytes.js";
import { type ImageSize, imageSizes } from "../models/image-size.js";
import type { ProcessedImage } from "../models/processed-image.js";
import { maxImageBytes, minImageHeight, minImageWidth } from "./image-limits.js";

const widths: Record<ImageSize, number> = { original: 1600, card: 640, thumb: 160 };
const rasterFormats = new Set(["jpeg", "png", "webp", "gif", "avif", "heif", "tiff"]);
const maxInputPixels = 50_000_000;

function unsupported(cause?: unknown): ValidationError {
  return new ValidationError(
    "image_unsupported",
    "This file is not an image Hako can use",
    {},
    cause === undefined ? {} : { cause },
  );
}

// Animated images keep their first frame; EXIF and other metadata are dropped.
export async function processImage(
  bytes: Uint8Array,
  { maxBytes = maxImageBytes }: { maxBytes?: number } = {},
): Promise<ProcessedImage> {
  assertMaxBytes(bytes.byteLength, maxBytes, "image_too_large");
  const input = () => sharp(bytes, { limitInputPixels: maxInputPixels }).rotate();
  let metadata: Metadata;
  try {
    metadata = await sharp(bytes, { limitInputPixels: maxInputPixels }).metadata();
  } catch (err) {
    throw unsupported(err);
  }
  if (!metadata.format || !rasterFormats.has(metadata.format)) throw unsupported();
  const swapped = (metadata.orientation ?? 1) >= 5;
  const width = swapped ? metadata.height : metadata.width;
  const height = swapped ? metadata.width : metadata.height;
  if (!width || !height || width < minImageWidth || height < minImageHeight) {
    throw new ValidationError(
      "image_too_small",
      `The image must be at least ${minImageWidth} × ${minImageHeight} pixels`,
      { width: width ?? 0, height: height ?? 0 },
    );
  }

  try {
    const [original, card, thumb] = await Promise.all(
      imageSizes.map((size) =>
        input()
          .resize({ width: widths[size], withoutEnlargement: true })
          .webp({ quality: 80 })
          .toBuffer({ resolveWithObject: true }),
      ),
    );
    if (!original || !card || !thumb) throw unsupported();
    return {
      width: original.info.width,
      height: original.info.height,
      files: { original: original.data, card: card.data, thumb: thumb.data },
      sha256: createHash("sha256").update(bytes).digest("hex"),
    };
  } catch (err) {
    if (err instanceof ValidationError) throw err;
    throw unsupported(err);
  }
}
