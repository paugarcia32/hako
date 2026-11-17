import { AccessLevel } from "@hako/schemas";
import { z } from "zod";

// Stored as the Better Auth key's permissions; only the level is kept, cumulativeness lives in core.
export const ApiKeyPermissions = z.object({ hako: z.tuple([AccessLevel]) });
export type ApiKeyPermissions = z.infer<typeof ApiKeyPermissions>;
