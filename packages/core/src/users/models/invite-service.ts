import type { UserRecord, UserRole } from "@hako/db";
import type { AcceptInviteInput } from "./accept-invite-input.js";
import type { CreatedInvite } from "./created-invite.js";
import type { InviteView } from "./invite-view.js";

export type InviteService = {
  create(createdBy: string, role: UserRole): CreatedInvite;
  list(): InviteView[];
  revoke(id: string): void;
  // What the link leads to, without spending it.
  check(token: string): InviteView;
  accept(token: string, input: AcceptInviteInput): Promise<UserRecord>;
};
