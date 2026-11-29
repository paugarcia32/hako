import type { InviteView } from "./invite-view.js";

// The token goes in the link; this is the only time Hako has it.
export type CreatedInvite = { invite: InviteView; token: string };
