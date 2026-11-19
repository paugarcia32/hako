import { eq } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { SettingsRepository } from "../models/settings-repository.js";
import { appSettings } from "../schema/settings.js";

export function createSettingsRepository(db: DbExecutor): SettingsRepository {
  return {
    get(key) {
      return db.select().from(appSettings).where(eq(appSettings.key, key)).get()?.value;
    },

    set(key, value, updatedAt) {
      db.insert(appSettings)
        .values({ key, value, updatedAt })
        .onConflictDoUpdate({ target: appSettings.key, set: { value, updatedAt } })
        .run();
    },
  };
}
