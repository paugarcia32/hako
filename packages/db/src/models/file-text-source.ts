export const fileTextSources = ["text_layer", "ocr"] as const;
export type FileTextSource = (typeof fileTextSources)[number];
