export const exportFormats = ["html", "csv", "hako"] as const;
export type ExportFormat = (typeof exportFormats)[number];
