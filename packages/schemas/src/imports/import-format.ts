import { z } from "zod";

export const importFormats = ["netscape", "csv"] as const;
export const ImportFormat = z.enum(importFormats);
export type ImportFormat = z.infer<typeof ImportFormat>;
