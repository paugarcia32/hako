import { z } from "zod";

// `hako`: a zip with everything (items, notes, text, original files) for another Hako.
export const exportFormats = ["html", "csv", "hako"] as const;
export const ExportFormat = z.enum(exportFormats);
export type ExportFormat = z.infer<typeof ExportFormat>;
