// Pages read per PDF and per OCR run. Beyond them the text layer alone is kept.
export const maxPdfPages = 500;
// Rendering density for scanned pages: enough for body text, small enough to stay quick.
export const ocrDpi = 200;
export const ocrPageTimeoutMs = 30_000;
