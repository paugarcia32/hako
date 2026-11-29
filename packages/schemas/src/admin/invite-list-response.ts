import { z } from "zod";
import { Invite } from "./invite.js";

export const InviteListResponse = z.object({ invites: z.array(Invite) });
export type InviteListResponse = z.infer<typeof InviteListResponse>;
