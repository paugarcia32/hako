import { z } from "zod";
import { ApiKeySummary } from "./api-key-summary.js";

export const ApiKeyListResponse = z.object({ apiKeys: z.array(ApiKeySummary) });
export type ApiKeyListResponse = z.infer<typeof ApiKeyListResponse>;
