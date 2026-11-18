import type { ItemSummary } from "@hako/schemas";
import type { ConnectionError } from "./connection-error.js";

export type SaveOutcome =
  | { kind: "notConfigured" }
  | { kind: "restricted" }
  | { kind: "saved"; created: boolean; item: ItemSummary }
  | { kind: "error"; error: ConnectionError };
