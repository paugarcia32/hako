import type { AccessLevel } from "@hako/schemas";

export type ApiKeyGrant = { level: AccessLevel; canDelete: boolean };
