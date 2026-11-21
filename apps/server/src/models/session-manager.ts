import type { SessionSummary } from "@hako/schemas";

export type SessionManager = {
  list(headers: Headers): Promise<SessionSummary[]>;
  revoke(headers: Headers, id: string): Promise<void>;
  revokeOthers(headers: Headers): Promise<number>;
};
