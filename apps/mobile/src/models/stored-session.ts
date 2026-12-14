import { z } from "zod";

export const StoredSession = z.object({
  serverUrl: z.string(),
  cookies: z.record(z.string(), z.object({ value: z.string(), expiresAt: z.number().optional() })),
});
export type StoredSession = z.infer<typeof StoredSession>;
