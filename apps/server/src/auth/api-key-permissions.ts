import type { AccessLevel } from "@hako/schemas";
import type { ApiKeyGrant } from "../models/api-key-grant.js";
import { ApiKeyPermissions } from "../models/api-key-permissions.js";

export function permissionsFor(level: AccessLevel, canDelete: boolean): ApiKeyPermissions {
  return canDelete ? { hako: [level], items: ["delete"] } : { hako: [level] };
}

export function grantFrom(permissions: unknown): ApiKeyGrant | undefined {
  const parsed = ApiKeyPermissions.safeParse(permissions);
  if (!parsed.success) return undefined;
  return { level: parsed.data.hako[0], canDelete: parsed.data.items !== undefined };
}
