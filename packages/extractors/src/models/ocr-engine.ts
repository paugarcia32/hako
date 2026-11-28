export type OcrEngine = {
  // Calls run one at a time; past `timeoutMs` the engine is restarted and the call fails with `ocr_timeout`.
  recognize(png: Uint8Array, options?: { timeoutMs?: number }): Promise<string>;
  close(): Promise<void>;
};
