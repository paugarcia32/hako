import { z } from "zod";
import { AccessLevel } from "../auth/access-level.js";

export const CreateApiKeyInput = z.object({
  name: z.string().trim().min(1).max(32),
  level: AccessLevel,
  canDelete: z.boolean().optional(),
});
export type CreateApiKeyInput = z.infer<typeof CreateApiKeyInput>;
