import type { AccessLevel } from "@hako/schemas";

export type ConnectionStatus =
  | { kind: "idle" }
  | { kind: "testing" }
  | { kind: "connected"; version: string; level: AccessLevel }
  | { kind: "error"; message: string };
