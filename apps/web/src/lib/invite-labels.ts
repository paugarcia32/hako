import type { Invite } from "@hako/schemas";
import { formatShortDate } from "@hako/ui/format";

export function inviteStatusText(invite: Invite, now: Date = new Date()): string {
  switch (invite.status) {
    case "pending":
      return `Open until ${formatShortDate(invite.expiresAt, now)}`;
    case "used":
      return invite.usedByEmail ? `Used by ${invite.usedByEmail}` : "Used";
    case "expired":
      return `Expired ${formatShortDate(invite.expiresAt, now)}`;
  }
}
