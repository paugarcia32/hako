import { NotFoundError, UnauthorizedError } from "@hako/core/errors";
import type { ApiKeySummary } from "@hako/schemas";
import { isAPIError } from "better-auth/api";
import type { ApiKeyManager } from "../models/api-key-manager.js";
import type { Auth } from "../models/auth.js";
import { BetterAuthApiKey } from "../models/better-auth-api-key.js";
import { grantFrom, permissionsFor } from "./api-key-permissions.js";

function toSummary(raw: unknown): ApiKeySummary | undefined {
  const key = BetterAuthApiKey.parse(raw);
  const grant = grantFrom(key.permissions);
  if (!grant) return undefined;
  return {
    id: key.id,
    name: key.name ?? "",
    level: grant.level,
    canDelete: grant.canDelete,
    start: key.start ?? undefined,
    createdAt: key.createdAt.toISOString(),
    lastUsedAt: key.lastRequest?.toISOString(),
  };
}

function notFound(id: string, cause: unknown) {
  return new NotFoundError("api_key_not_found", "API key not found", { id }, { cause });
}

export function createApiKeyManager(auth: Auth): ApiKeyManager {
  async function sessionUserId(headers: Headers): Promise<string> {
    const session = await auth.api.getSession({ headers });
    if (!session) throw new UnauthorizedError("unauthenticated", "Sign in first");
    return session.user.id;
  }

  async function list(headers: Headers): Promise<ApiKeySummary[]> {
    const { apiKeys } = await auth.api.listApiKeys({ headers, query: { sortBy: "createdAt" } });
    return apiKeys.flatMap((key) => toSummary(key) ?? []);
  }

  return {
    list,

    async create(headers, { name, level, canDelete = false }) {
      const userId = await sessionUserId(headers);
      // Permissions are a server-only field: Better Auth rejects them on calls that carry request headers.
      const created = await auth.api.createApiKey({
        body: { name, userId, permissions: permissionsFor(level, canDelete) },
      });
      const summary = toSummary(created);
      if (!summary) throw new Error("Created API key has no Hako level");
      return { ...summary, key: created.key };
    },

    async update(headers, id, { canDelete }) {
      const userId = await sessionUserId(headers);
      const current = (await list(headers)).find((key) => key.id === id);
      if (!current) throw notFound(id, undefined);
      try {
        const updated = await auth.api.updateApiKey({
          body: { keyId: id, userId, permissions: permissionsFor(current.level, canDelete) },
        });
        const summary = toSummary(updated);
        if (!summary) throw new Error("Updated API key has no Hako level");
        return summary;
      } catch (err) {
        if (isAPIError(err) && err.status === "NOT_FOUND") throw notFound(id, err);
        throw err;
      }
    },

    async revoke(headers, id) {
      try {
        await auth.api.deleteApiKey({ headers, body: { keyId: id } });
      } catch (err) {
        if (isAPIError(err) && err.status === "NOT_FOUND") throw notFound(id, err);
        throw err;
      }
    },
  };
}
