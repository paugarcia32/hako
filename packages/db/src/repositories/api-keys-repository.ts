import { and, inArray, isNotNull } from "drizzle-orm";
import type { ApiKeyRef } from "../models/api-key-ref.js";
import type { ApiKeysRepository } from "../models/api-keys-repository.js";
import type { DbExecutor } from "../models/db-executor.js";
import type { LibraryScope } from "../models/library-scope.js";
import { apikey } from "../schema/auth.js";
import { ownedBy } from "./library-scope.js";

export function createApiKeysRepository(db: DbExecutor, scope: LibraryScope): ApiKeysRepository {
  const owned = ownedBy(scope, apikey.referenceId);

  return {
    findByNames(names) {
      if (names.length === 0) return [];
      const lowered = names.map((n) => n.toLowerCase());
      return db
        .select({ id: apikey.id, name: apikey.name })
        .from(apikey)
        .where(and(owned, isNotNull(apikey.name)))
        .all()
        .flatMap(({ id, name }): ApiKeyRef[] =>
          name !== null && lowered.includes(name.toLowerCase()) ? [{ id, name }] : [],
        );
    },

    list() {
      return db
        .select({ id: apikey.id, name: apikey.name })
        .from(apikey)
        .where(owned)
        .orderBy(apikey.createdAt)
        .all()
        .map(({ id, name }) => ({ id, name: name ?? "" }));
    },

    findByIds(ids) {
      if (ids.length === 0) return [];
      return db
        .select({ id: apikey.id, name: apikey.name })
        .from(apikey)
        .where(and(owned, inArray(apikey.id, ids)))
        .all()
        .map(({ id, name }) => ({ id, name: name ?? "" }));
    },
  };
}
