import { z } from "zod";

export const csvProfiles = ["generic", "raindrop", "pocket", "instapaper", "readwise"] as const;
export const CsvProfile = z.enum(csvProfiles);
export type CsvProfile = z.infer<typeof CsvProfile>;
