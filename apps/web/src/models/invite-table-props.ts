import type { Invite } from "@hako/schemas";

export type InviteTableProps = { invites: Invite[]; onRevoke(invite: Invite): void };
