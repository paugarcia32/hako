import type { FeedPatch } from "@hako/db";
import { recordActivity } from "../activity/record-activity.js";
import { fromStatesData } from "../feeds/entry-states.js";
import { refreshFeedJob } from "../feeds/feed-jobs.js";
import { feedDisplayTitle } from "../feeds/feed-rules.js";
import { EntryStatesData } from "../feeds/models/entry-states-data.js";
import { FeedUpdatedData } from "../feeds/models/feed-updated-data.js";
import { quote } from "../operations/quote.js";
import type { Inverse } from "./models/inverse.js";
import { parseData, undoConflict } from "./undo-conflict.js";

export const undoFeedSubscribed: Inverse = ({ op, row }) => {
  const feed = op.repos.feeds.findById(row.targetId);
  if (!feed) throw undoConflict(row, "the feed was removed since");
  recordActivity(op, {
    action: "feed.unsubscribed",
    targetKind: "feed",
    targetId: feed.id,
    data: { url: feed.url, title: feedDisplayTitle(feed), reason: "undo" },
  });
  op.repos.feeds.delete(feed.id);
};

export const undoFeedUpdated: Inverse = ({ op, row, enqueue }) => {
  const data = parseData(row, FeedUpdatedData);
  const { repos } = op;
  const feed = repos.feeds.findById(row.targetId);
  if (!feed) throw undoConflict(row, "the feed was removed since");
  const changed = () => undoConflict(row, `${quote(feedDisplayTitle(feed))} changed since`);
  const patch: FeedPatch = { updatedAt: op.runtime.now() };

  if (data.customTitle) {
    if (feed.customTitle !== data.customTitle.to) throw changed();
    patch.customTitle = data.customTitle.from;
  }
  if (data.destination) {
    if (feed.destination !== data.destination.to) throw changed();
    if (data.destination.from) patch.destination = data.destination.from;
  }
  if (data.projectId) {
    if (feed.destinationProjectId !== data.projectId.to) throw changed();
    const from = data.projectId.from;
    if (from && !repos.projects.findById(from)) {
      throw undoConflict(row, "its previous project was deleted");
    }
    patch.destinationProjectId = from;
  }
  if (data.url) {
    if (feed.url !== data.url.to) throw changed();
    const from = data.url.from;
    if (from) {
      const other = repos.feeds.findByUrl(from);
      if (other && other.id !== feed.id)
        throw undoConflict(row, "another feed uses its old address");
      Object.assign(patch, {
        url: from,
        etag: undefined,
        lastModified: undefined,
        consecutiveFailures: 0,
        lastError: undefined,
        nextFetchAt: op.runtime.now(),
      });
      enqueue(refreshFeedJob(feed.id), repos.jobs);
    }
  }
  repos.feeds.update(feed.id, patch);
};

// Read, dismiss, restore and save all record the entries' state before the change.
export const undoEntryStates: Inverse = ({ op, row }) => {
  const states = fromStatesData(parseData(row, EntryStatesData));
  const existing = new Set(op.repos.feedEntries.states(states.map((s) => s.id)).map((s) => s.id));
  op.repos.feedEntries.restoreStates(states.filter((s) => existing.has(s.id)));
};
