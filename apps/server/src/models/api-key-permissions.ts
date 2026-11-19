import { AccessLevel } from "@hako/schemas";
import { z } from "zod";

// Stored as the Better Auth key's permissions: the level, plus `items: ["delete"]` for keys that
// may move items to the trash. Cumulativeness and the delete rule live in core.
export const ApiKeyPermissions = z.object({
  hako: z.tuple([AccessLevel]),
  items: z.tuple([z.literal("delete")]).optional(),
});
export type ApiKeyPermissions = z.infer<typeof ApiKeyPermissions>;
