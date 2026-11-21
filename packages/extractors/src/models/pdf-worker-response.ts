import type { PdfWorkerError } from "./pdf-worker-error.js";
import type { PdfWorkerResult } from "./pdf-worker-result.js";

export type PdfWorkerResponse =
  | { id: number; ok: true; result: PdfWorkerResult }
  | { id: number; ok: false; error: PdfWorkerError };
