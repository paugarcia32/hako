import { NotFoundError, UnauthorizedError } from "@hako/core/errors";
import type { ApiKeySummary } from "@hako/schemas";
import { isAPIError } from "better-auth/api";
import type { ApiKeyManager } from "../models/api-key-manager.js";
import type { Auth } from "../models/auth.js";
import { BetterAuthApiKey } from "../models/better-auth-api-key.js";
import { levelFrom, permissionsFor } from "./api-key-permissions.js";

function toSummary(raw: unknown): ApiKeySummary | undefined {
  const key = BetterAuthApiKey.parse(raw);
  const level = levelFrom(key.permissions);
  if (!level) return undefined;
  return {
    id: key.id,
    name: key.name ?? "",
    level,
    start: key.start ?? undefined,
    createdAt: key.createdAt.toISOString(),
    lastUsedAt: key.lastRequest?.toISOString(),
  };
}

export function createApiKeyManager(auth: Auth): ApiKeyManager {
  return {
    async list(headers) {
      const { apiKeys } = await auth.api.listApiKeys({ headers, query: { sortBy: "createdAt" } });
      return apiKeys.flatMap((key) => toSummary(key) ?? []);
    },

    async create(headers, { name, level }) {
      const session = await auth.api.getSession({ headers });
      if (!session) throw new UnauthorizedError("unauthenticated", "Sign in first");
      // Permissions are a server-only field: Better Auth rejects them on calls that carry request headers.
      const created = await auth.api.createApiKey({
        body: { name, userId: session.user.id, permissions: permissionsFor(level) },
      });
      const summary = toSummary(created);
      if (!summary) throw new Error("Created API key has no Hako level");
      return { ...summary, key: created.key };
    },

    async revoke(headers, id) {
      try {
        await auth.api.deleteApiKey({ headers, body: { keyId: id } });
      } catch (err) {
        if (isAPIError(err) && err.status === "NOT_FOUND") {
          throw new NotFoundError("api_key_not_found", "API key not found", { id }, { cause: err });
        }
        throw err;
      }
    },
  };
}
