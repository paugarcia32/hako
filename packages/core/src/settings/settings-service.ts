import { recordActivity } from "../activity/record-activity.js";
import { assertUser } from "../auth/assert-user.js";
import { withOperation } from "../operations/with-operation.js";
import type { SettingsService } from "./models/settings-service.js";
import type { SettingsServiceDeps } from "./models/settings-service-deps.js";
import { readTrashRetention, trashRetentionKey } from "./trash-retention.js";

export function createSettingsService(deps: SettingsServiceDeps): SettingsService {
  const { store } = deps;

  return {
    get() {
      return { trashRetention: readTrashRetention(store) };
    },

    update(actor, update) {
      assertUser(actor);
      return withOperation(deps, actor, "Changed trash retention", (op) => {
        const current = readTrashRetention(op.repos);
        const next = update.trashRetention;
        if (next !== undefined && next !== current) {
          op.repos.settings.set(trashRetentionKey, next, deps.now());
          recordActivity(op, {
            action: "settings.updated",
            targetType: "settings",
            targetId: trashRetentionKey,
            data: { [trashRetentionKey]: { from: current, to: next } },
          });
        }
        return { trashRetention: readTrashRetention(op.repos) };
      });
    },
  };
}
