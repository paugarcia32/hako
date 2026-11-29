import { z } from "zod";
import { Password } from "../account/password.js";
import { UserRole } from "../auth/user-role.js";

export const CreateUserInput = z.object({
  email: z.email().max(254),
  name: z.string().trim().min(1).max(64),
  password: Password,
  role: UserRole,
});
export type CreateUserInput = z.infer<typeof CreateUserInput>;
