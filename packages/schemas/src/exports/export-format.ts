import { z } from "zod";

export const exportFormats = ["html", "csv", "hako"] as const;
export const ExportFormat = z.enum(exportFormats);
export type ExportFormat = z.infer<typeof ExportFormat>;
