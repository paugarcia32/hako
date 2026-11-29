import { z } from "zod";
import { UserRole } from "../auth/user-role.js";

export const UpdateUserInput = z
  .object({ role: UserRole.optional(), banned: z.boolean().optional() })
  .refine((input) => input.role !== undefined || input.banned !== undefined, {
    message: "Change the role, the ban, or both",
  });
export type UpdateUserInput = z.infer<typeof UpdateUserInput>;
