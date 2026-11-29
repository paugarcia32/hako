import { z } from "zod";
import { UserRole } from "../auth/user-role.js";

export const inviteStatuses = ["pending", "used", "expired"] as const;
export const InviteStatus = z.enum(inviteStatuses);
export type InviteStatus = z.infer<typeof InviteStatus>;

export const Invite = z.object({
  id: z.string(),
  role: UserRole,
  status: InviteStatus,
  createdAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
  usedAt: z.iso.datetime().optional(),
  usedByEmail: z.string().optional(),
});
export type Invite = z.infer<typeof Invite>;
