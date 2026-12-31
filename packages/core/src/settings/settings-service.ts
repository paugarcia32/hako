import type { JsonValue, Repositories } from "@hako/db";
import { recordActivity } from "../activity/record-activity.js";
import { assertUser } from "../auth/assert-user.js";
import { withOperation } from "../operations/with-operation.js";
import { agentSessionGapKey, readAgentSessionGapMinutes } from "./agent-session-gap.js";
import { archiveFallbackKey, readArchiveFallback } from "./archive-fallback.js";
import { defaultLayoutKey, readDefaultLayout } from "./default-layout.js";
import { feedRefreshKey, readFeedRefreshMinutes } from "./feed-refresh.js";
import type { AppSettingsValues } from "./models/app-settings-values.js";
import type { SettingsService } from "./models/settings-service.js";
import type { SettingsServiceDeps } from "./models/settings-service-deps.js";
import { readTrashRetention, trashRetentionKey } from "./trash-retention.js";

function read(repos: Pick<Repositories, "settings">): AppSettingsValues {
  return {
    trashRetention: readTrashRetention(repos),
    feedRefreshMinutes: readFeedRefreshMinutes(repos),
    archiveFallback: readArchiveFallback(repos),
    agentSessionGapMinutes: readAgentSessionGapMinutes(repos),
    defaultLayout: readDefaultLayout(repos),
  };
}

export function createSettingsService(deps: SettingsServiceDeps): SettingsService {
  const { store } = deps;

  return {
    get() {
      return read(store);
    },

    update(actor, update) {
      assertUser(actor);
      return withOperation(deps, actor, "Changed settings", (op) => {
        const { repos } = op;
        const current = read(repos);
        const now = deps.now();
        const changed: string[] = [];
        const record = (key: string, from: JsonValue, to: JsonValue) => {
          repos.settings.set(key, to, now);
          recordActivity(op, {
            action: "settings.updated",
            targetKind: "settings",
            targetId: key,
            data: { [key]: { from, to } },
          });
        };

        const retention = update.trashRetention;
        if (retention !== undefined && retention !== current.trashRetention) {
          record(trashRetentionKey, current.trashRetention, retention);
          changed.push("trash retention");
        }
        const minutes = update.feedRefreshMinutes;
        if (minutes !== undefined && minutes !== current.feedRefreshMinutes) {
          record(feedRefreshKey, current.feedRefreshMinutes, minutes);
          repos.feeds.reschedule(minutes * 60 * 1000, now);
          changed.push("feed refresh interval");
        }
        const archive = update.archiveFallback;
        if (archive !== undefined && archive !== current.archiveFallback) {
          record(archiveFallbackKey, current.archiveFallback, archive);
          changed.push("archive fallback");
        }
        const gap = update.agentSessionGapMinutes;
        if (gap !== undefined && gap !== current.agentSessionGapMinutes) {
          record(agentSessionGapKey, current.agentSessionGapMinutes, gap);
          repos.operations.recomputeSessions(gap * 60 * 1000);
          changed.push("agent session gap");
        }
        const layout = update.defaultLayout;
        if (layout !== undefined && layout !== current.defaultLayout) {
          record(defaultLayoutKey, current.defaultLayout, layout);
          changed.push("default view");
        }
        if (changed.length > 0) op.setLabel(`Changed ${changed.join(" and ")}`);
        return read(repos);
      });
    },
  };
}
