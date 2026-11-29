import { z } from "zod";
import { Password } from "../account/password.js";

export const AcceptInviteInput = z.object({
  email: z.email().max(254),
  name: z.string().trim().min(1).max(64),
  password: Password,
});
export type AcceptInviteInput = z.infer<typeof AcceptInviteInput>;
