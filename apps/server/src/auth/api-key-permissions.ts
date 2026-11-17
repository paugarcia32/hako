import type { AccessLevel } from "@hako/schemas";
import { ApiKeyPermissions } from "../models/api-key-permissions.js";

export function permissionsFor(level: AccessLevel): ApiKeyPermissions {
  return { hako: [level] };
}

export function levelFrom(permissions: unknown): AccessLevel | undefined {
  const parsed = ApiKeyPermissions.safeParse(permissions);
  return parsed.success ? parsed.data.hako[0] : undefined;
}
