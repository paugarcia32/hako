import type { ImageSize } from "./image-size.js";

export type ProcessedImage = {
  // Of the `original` size, as stored.
  width: number;
  height: number;
  files: Record<ImageSize, Uint8Array>;
  // Of the bytes that came in, to tell one source image from another.
  sha256: string;
};
