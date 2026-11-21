import { z } from "zod";
import { maxPasswordLength } from "./password.js";

export const ChangeEmailInput = z.object({
  newEmail: z.email(),
  currentPassword: z.string().min(1).max(maxPasswordLength),
});
export type ChangeEmailInput = z.infer<typeof ChangeEmailInput>;
