import { and, eq } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { LibraryScope } from "../models/library-scope.js";
import type { SettingsRepository } from "../models/settings-repository.js";
import { userSettings } from "../schema/settings.js";
import { ownerOf } from "./library-scope.js";

export function createSettingsRepository(db: DbExecutor, scope: LibraryScope): SettingsRepository {
  return {
    get(key) {
      return db
        .select({ value: userSettings.value })
        .from(userSettings)
        .where(and(eq(userSettings.userId, ownerOf(scope)), eq(userSettings.key, key)))
        .get()?.value;
    },

    set(key, value, updatedAt) {
      db.insert(userSettings)
        .values({ userId: ownerOf(scope), key, value, updatedAt })
        .onConflictDoUpdate({
          target: [userSettings.userId, userSettings.key],
          set: { value, updatedAt },
        })
        .run();
    },
  };
}
