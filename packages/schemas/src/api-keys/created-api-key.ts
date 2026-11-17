import { z } from "zod";
import { ApiKeySummary } from "./api-key-summary.js";

export const CreatedApiKey = ApiKeySummary.extend({ key: z.string().min(1) });
export type CreatedApiKey = z.infer<typeof CreatedApiKey>;
