import { z } from "zod";

export const ApiKeyMetadata = z.object({ revokedAt: z.iso.datetime().optional() });
export type ApiKeyMetadata = z.infer<typeof ApiKeyMetadata>;
