export type PdfWorkerResult =
  | { type: "opened"; pages: number }
  | { type: "title"; title?: string }
  | { type: "pageText"; text: string }
  | { type: "readText"; pages: string[]; title?: string }
  | { type: "png"; png: Uint8Array<ArrayBuffer> };
