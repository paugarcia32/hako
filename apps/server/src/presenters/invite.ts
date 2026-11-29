import type { InviteView } from "@hako/core/users";
import type { Invite } from "@hako/schemas";

export function toInvite(invite: InviteView): Invite {
  return {
    id: invite.id,
    role: invite.role,
    status: invite.status,
    createdAt: invite.createdAt.toISOString(),
    expiresAt: invite.expiresAt.toISOString(),
    ...(invite.usedAt && { usedAt: invite.usedAt.toISOString() }),
    ...(invite.usedByEmail && { usedByEmail: invite.usedByEmail }),
  };
}
