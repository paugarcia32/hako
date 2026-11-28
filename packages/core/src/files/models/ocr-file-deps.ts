import type { OcrEngine } from "@hako/extractors";
import type { FileDeps } from "./file-deps.js";

export type OcrFileDeps = FileDeps & {
  ocr: OcrEngine;
  maxOcrPages: number;
};
