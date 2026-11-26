export const importFormats = ["netscape", "csv", "pinboard", "urls"] as const;
export type ImportFormat = (typeof importFormats)[number];
