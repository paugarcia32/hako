export const importFormats = ["netscape", "csv"] as const;
export type ImportFormat = (typeof importFormats)[number];
