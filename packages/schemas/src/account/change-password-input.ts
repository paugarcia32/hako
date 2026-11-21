import { z } from "zod";
import { maxPasswordLength, Password } from "./password.js";

export const ChangePasswordInput = z.object({
  currentPassword: z.string().min(1).max(maxPasswordLength),
  newPassword: Password,
  revokeOtherSessions: z.boolean(),
});
export type ChangePasswordInput = z.infer<typeof ChangePasswordInput>;
