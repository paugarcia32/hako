export type PdfWorkerRequest =
  | { id: number; type: "open"; bytes: Uint8Array<ArrayBuffer> }
  | { id: number; type: "title" }
  | { id: number; type: "pageText"; page: number }
  | { id: number; type: "readText" }
  | { id: number; type: "render"; page: number; dpi: number };
