import type { ImageSize } from "./image-size.js";

export type ProcessedImage = {
  width: number;
  height: number;
  files: Record<ImageSize, Uint8Array>;
  sha256: string;
};
