import { z } from "zod";
import { ImportSummary } from "./import-summary.js";

export const ImportListResponse = z.object({ imports: z.array(ImportSummary) });
export type ImportListResponse = z.infer<typeof ImportListResponse>;
