import type { InviteRecord } from "./invite-record.js";
import type { NewInvite } from "./new-invite.js";
import type { NewUser } from "./new-user.js";

export type InvitesRepository = {
  insert(invite: NewInvite): void;
  // Newest first.
  list(limit: number): InviteRecord[];
  findByTokenHash(tokenHash: string): InviteRecord | undefined;
  // Removes an invite nobody used yet; returns whether there was one.
  deleteUnused(id: string): boolean;
  // Creates the user and spends the invite in one transaction; false when the invite was
  // already used or had expired, and then nothing is written.
  accept(tokenHash: string, user: NewUser, now: Date): boolean;
};
