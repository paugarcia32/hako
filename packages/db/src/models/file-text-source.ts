// `text_layer`: read from the file itself; `ocr`: read from its pixels.
export const fileTextSources = ["text_layer", "ocr"] as const;
export type FileTextSource = (typeof fileTextSources)[number];
