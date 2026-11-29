import { z } from "zod";
import { UserRole } from "../auth/user-role.js";

export const CreateInviteInput = z.object({ role: UserRole });
export type CreateInviteInput = z.infer<typeof CreateInviteInput>;
