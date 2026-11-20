import type { FeedEntryState } from "@hako/db";
import { recordActivity } from "../activity/record-activity.js";
import { assertLevel } from "../auth/assert-level.js";
import { NotFoundError } from "../errors.js";
import { requireProjectId } from "../items/revise-item.js";
import { quote } from "../operations/quote.js";
import { withOperation } from "../operations/with-operation.js";
import { toStatesData } from "./entry-states.js";
import { decodeEntryCursor, encodeEntryCursor } from "./feed-cursor.js";
import type { FeedEntryList } from "./models/feed-entry-list.js";
import type { FeedEntryService } from "./models/feed-entry-service.js";
import type { FeedEntryServiceDeps } from "./models/feed-entry-service-deps.js";
import type { SavedFeedEntry } from "./models/saved-feed-entry.js";
import { saveEntries } from "./save-entries.js";

const defaultPageSize = 50;

function entries(count: number): string {
  return count === 1 ? "1 entry" : `${count} entries`;
}

export function createFeedEntryService(deps: FeedEntryServiceDeps): FeedEntryService {
  const { store } = deps;

  return {
    list(filter) {
      const { entries, next } = store.feedEntries.list({
        view: filter.view,
        limit: filter.limit ?? defaultPageSize,
        ...(filter.feedId && { feedId: filter.feedId }),
        ...(filter.cursor && { after: decodeEntryCursor(filter.cursor) }),
      });
      const page: FeedEntryList = { entries };
      if (next) page.nextCursor = encodeEntryCursor(next);
      return page;
    },

    markRead(actor, ids, read) {
      assertLevel(actor, "reorganize");
      const label = read ? "Marked read" : "Marked unread";
      return withOperation(deps, actor, label, (op) => {
        const before = new Map(op.repos.feedEntries.states(ids).map((s) => [s.id, s]));
        const changed = op.repos.feedEntries.setRead(ids, read ? deps.now() : undefined);
        if (changed.length === 0) return 0;
        const from = changed.flatMap((id) => before.get(id) ?? []);
        recordActivity(op, {
          action: "feed_entry.read",
          targetType: "feed_entry",
          targetId: changed[0] ?? "",
          data: toStatesData(from),
        });
        op.setLabel(`${label} ${entries(changed.length)}`);
        return changed.length;
      });
    },

    markAllRead(actor, before, feedId) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Marked all read", (op) => {
        const changed = op.repos.feedEntries.markAllRead(feedId, before, deps.now());
        if (changed.length === 0) return 0;
        const from = changed.map((id): FeedEntryState => ({ id, outcome: "none" }));
        recordActivity(op, {
          action: "feed_entry.read",
          targetType: "feed_entry",
          targetId: feedId ?? "all",
          data: toStatesData(from),
        });
        op.setLabel(`Marked ${entries(changed.length)} read`);
        return changed.length;
      });
    },

    dismiss(actor, ids) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Dismissed", (op) => {
        const { repos } = op;
        const from = repos.feedEntries.states(ids).filter((s) => s.outcome !== "dismissed");
        if (from.length === 0) return 0;
        repos.feedEntries.setOutcome(
          from.map((s) => s.id),
          "dismissed",
          deps.now(),
        );
        recordActivity(op, {
          action: "feed_entry.dismissed",
          targetType: "feed_entry",
          targetId: from[0]?.id ?? "",
          data: toStatesData(from),
        });
        op.setLabel(`Dismissed ${entries(from.length)}`);
        return from.length;
      });
    },

    undismiss(actor, ids) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Restored", (op) => {
        const { repos } = op;
        const from = repos.feedEntries.states(ids).filter((s) => s.outcome === "dismissed");
        if (from.length === 0) return 0;
        const now = deps.now();
        repos.feedEntries.restoreStates(
          from.map((s): FeedEntryState => {
            const next: FeedEntryState = { ...s, outcome: s.itemId ? "saved" : "none" };
            if (s.itemId) next.outcomeAt = now;
            else delete next.outcomeAt;
            return next;
          }),
        );
        recordActivity(op, {
          action: "feed_entry.undismissed",
          targetType: "feed_entry",
          targetId: from[0]?.id ?? "",
          data: toStatesData(from),
        });
        op.setLabel(`Restored ${entries(from.length)}`);
        return from.length;
      });
    },

    save(actor, ids, projectId) {
      assertLevel(actor, "add");
      return withOperation(deps, actor, "Saved", (op): SavedFeedEntry[] => {
        const { repos } = op;
        const found = new Map(repos.feedEntries.findByIds(ids).map((e) => [e.id, e]));
        const missing = ids.find((id) => !found.has(id));
        if (missing) {
          throw new NotFoundError("feed_entry_not_found", "Feed entry not found", { id: missing });
        }
        if (projectId) requireProjectId(repos, projectId);
        const ordered = ids.flatMap((id) => found.get(id) ?? []);
        const results = saveEntries(op, deps.enqueue, ordered, projectId);
        const project = projectId ? repos.projects.findById(projectId) : undefined;
        const first = ordered[0];
        const target = project ? ` to ${quote(project.name)}` : "";
        op.setLabel(
          ordered.length === 1 && first
            ? `Saved ${quote(first.title)}${target}`
            : `Saved ${entries(ordered.length)}${target}`,
        );
        const saved = new Map(repos.feedEntries.findByIds(ids).map((e) => [e.id, e]));
        return ordered.flatMap((entry) => {
          const current = saved.get(entry.id);
          const result = results.get(entry.id);
          return current && result ? [{ entry: current, result }] : [];
        });
      });
    },
  };
}
