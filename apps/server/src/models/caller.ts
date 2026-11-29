import type { Actor } from "@hako/core/auth";
import type { UserRole } from "@hako/schemas";

// Who is calling: the library's user and, for a session, that user's role.
export type Caller = { userId: string; actor: Actor; role?: UserRole };
