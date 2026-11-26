import { z } from "zod";
import { AccessLevel } from "../auth/access-level.js";

export const ApiKeySummary = z.object({
  id: z.string(),
  name: z.string(),
  level: AccessLevel,
  canDelete: z.boolean(),
  start: z.string().optional(),
  createdAt: z.iso.datetime(),
  lastUsedAt: z.iso.datetime().optional(),
  revokedAt: z.iso.datetime().optional(),
});
export type ApiKeySummary = z.infer<typeof ApiKeySummary>;
