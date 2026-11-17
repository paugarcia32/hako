import { z } from "zod";

// Better Auth answers `null` when there is no session.
export const SessionResponse = z
  .object({ user: z.object({ id: z.string(), email: z.string() }) })
  .nullable();
export type SessionResponse = z.infer<typeof SessionResponse>;
