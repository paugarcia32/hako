import type { AccessLevel } from "@hako/schemas";

export type Actor =
  | { kind: "user" }
  | { kind: "apiKey"; id: string; name: string; level: AccessLevel; canDelete: boolean }
  | { kind: "system" }
  | { kind: "feed"; id: string };
