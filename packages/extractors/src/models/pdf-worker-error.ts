export type PdfWorkerError = {
  code: string;
  message: string;
  details?: unknown;
  cause?: string;
};
