import { z } from "zod";
import { UserRole } from "./user-role.js";

// Better Auth answers `null` when there is no session.
export const SessionResponse = z
  .object({
    user: z.object({ id: z.string(), email: z.string(), role: UserRole.catch("user") }),
  })
  .nullable();
export type SessionResponse = z.infer<typeof SessionResponse>;
