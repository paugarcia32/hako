import { z } from "zod";

export const CsvRecord = z.record(z.string(), z.string().optional());
export type CsvRecord = z.infer<typeof CsvRecord>;
