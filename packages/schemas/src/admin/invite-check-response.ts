import { z } from "zod";
import { UserRole } from "../auth/user-role.js";
import { InviteStatus } from "./invite.js";

// What someone with the link may know: whether it still works and the role it gives.
export const InviteCheckResponse = z.object({ status: InviteStatus, role: UserRole });
export type InviteCheckResponse = z.infer<typeof InviteCheckResponse>;
