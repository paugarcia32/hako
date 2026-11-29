import { z } from "zod";
import { Invite } from "./invite.js";

// The token is only ever answered here: the link is `/invite/<token>`.
export const CreatedInvite = z.object({ invite: Invite, token: z.string() });
export type CreatedInvite = z.infer<typeof CreatedInvite>;
