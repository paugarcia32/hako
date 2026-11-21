export type OcrEngine = {
  // PNG bytes in, the text found in them out (empty when nothing was read). Calls run one at a
  // time; past `timeoutMs` the engine is restarted and the call fails with `ocr_timeout`.
  recognize(png: Uint8Array, options?: { timeoutMs?: number }): Promise<string>;
  close(): Promise<void>;
};
