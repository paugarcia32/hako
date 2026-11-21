import type { PdfWorkerResult } from "./pdf-worker-result.js";

export type PdfPendingCall = {
  resolve: (result: PdfWorkerResult) => void;
  reject: (error: Error) => void;
};
