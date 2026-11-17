import type { ApiKeySummary } from "@hako/schemas";

export type ApiKeysState =
  | { kind: "loading" }
  | { kind: "ready"; keys: ApiKeySummary[] }
  | { kind: "error"; message: string };
