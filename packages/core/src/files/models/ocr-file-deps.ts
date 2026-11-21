import type { OcrEngine } from "@hako/extractors";
import type { FileDeps } from "./file-deps.js";

export type OcrFileDeps = FileDeps & {
  ocr: OcrEngine;
  // `HAKO_OCR_MAX_PAGES`: scanned pages read per PDF.
  maxOcrPages: number;
};
