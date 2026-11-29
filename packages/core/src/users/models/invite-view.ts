import type { InviteRecord } from "@hako/db";
import type { InviteStatus } from "./invite-status.js";

export type InviteView = InviteRecord & { status: InviteStatus };
