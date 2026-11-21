import type { SessionSummary } from "@hako/schemas";

export type AccountSessionsState =
  | { kind: "loading" }
  | { kind: "ready"; sessions: SessionSummary[] }
  | { kind: "error"; message: string };
