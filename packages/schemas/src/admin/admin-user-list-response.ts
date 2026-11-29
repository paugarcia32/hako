import { z } from "zod";
import { AdminUser } from "./admin-user.js";

export const AdminUserListResponse = z.object({ users: z.array(AdminUser) });
export type AdminUserListResponse = z.infer<typeof AdminUserListResponse>;
