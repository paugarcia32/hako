import { z } from "zod";

// The subset of Better Auth's API key record that Hako reads; parsed instead of trusted.
export const BetterAuthApiKey = z.object({
  id: z.string(),
  name: z.string().nullish(),
  start: z.string().nullish(),
  permissions: z.unknown(),
  createdAt: z.coerce.date(),
  lastRequest: z.coerce.date().nullish(),
  enabled: z.boolean().nullish(),
  metadata: z.unknown(),
});
export type BetterAuthApiKey = z.infer<typeof BetterAuthApiKey>;
