import { z } from "zod";
import { UserRole } from "../auth/user-role.js";

export const AdminUser = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string(),
  role: UserRole,
  banned: z.boolean(),
  itemCount: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
  lastActiveAt: z.iso.datetime().optional(),
});
export type AdminUser = z.infer<typeof AdminUser>;
