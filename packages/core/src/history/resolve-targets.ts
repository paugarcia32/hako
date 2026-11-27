import type { Repositories } from "@hako/db";
import type { TargetRef } from "@hako/schemas";
import { feedDisplayTitle } from "../feeds/feed-rules.js";
import type { PrefetchingTargetResolver } from "./models/target-resolver.js";

type Found = Pick<TargetRef, "name" | "state">;

const missingNames = {
  item: "Deleted item",
  project: "Deleted project",
  tag: "Deleted tag",
  smart_view: "Deleted view",
  feed: "Removed feed",
  feed_entry: "Removed entry",
  job: "Finished job",
  import: "Import",
  export: "Export",
  trash: "Trash",
  settings: "Settings",
} satisfies Record<TargetRef["kind"], string>;

const lookups = {
  item: (repos, id) => {
    const live = repos.items.findById(id);
    if (live) return { name: live.title, state: "live" };
    const trashed = repos.trash.findItem(id);
    return trashed && { name: trashed.title, state: "trashed" };
  },
  project: (repos, id) => {
    const trashed = repos.trash.findProject(id);
    if (trashed) return { name: trashed.name, state: "trashed" };
    const live = repos.projects.findById(id);
    return live && { name: live.name, state: "live" };
  },
  tag: (repos, id) => {
    const tag = repos.tags.findById(id);
    return tag && { name: tag.name, state: "live" };
  },
  smart_view: (repos, id) => {
    const view = repos.smartViews.findById(id);
    return view && { name: view.name, state: "live" };
  },
  feed: (repos, id) => {
    const feed = repos.feeds.findById(id);
    return feed && { name: feedDisplayTitle(feed), state: "live" };
  },
  feed_entry: (repos, id) => {
    const entry = repos.feedEntries.findById(id);
    return entry && { name: entry.title, state: "live" };
  },
  job: (repos, id) => {
    const job = repos.jobs.findById(id);
    return job && { name: job.type, state: "live" };
  },
  import: (repos, id) => {
    const found = repos.imports.findById(id);
    return found && { name: found.filename, state: "live" };
  },
  export: (repos, id) => {
    const found = repos.exports.findById(id);
    return found && { name: found.filename, state: "live" };
  },
  trash: () => ({ name: "Trash", state: "live" }),
  settings: (_repos, id) => ({ name: id, state: "live" }),
} satisfies Record<TargetRef["kind"], (repos: Repositories, id: string) => Found | undefined>;

// One lookup per target for a whole response: a page of operations names the same items often.
export function createTargetResolver(repos: Repositories): PrefetchingTargetResolver {
  const cache = new Map<string, Found | undefined>();
  const resolve = (kind: TargetRef["kind"], id: string, fallbackName?: string): TargetRef => {
    const key = `${kind}:${id}`;
    if (!cache.has(key)) cache.set(key, lookups[kind](repos, id));
    const found = cache.get(key);
    return found
      ? { kind, id, ...found }
      : { kind, id, name: fallbackName ?? missingNames[kind], state: "missing" };
  };
  return Object.assign(resolve, {
    prefetchItems(ids: string[]) {
      const pending = [...new Set(ids)].filter((id) => !cache.has(`item:${id}`));
      for (const id of pending) cache.set(`item:${id}`, undefined);
      for (const { id, title } of repos.items.findTitles(pending)) {
        cache.set(`item:${id}`, { name: title, state: "live" });
      }
      for (const { id, title } of repos.trash.findItemTitles(pending)) {
        cache.set(`item:${id}`, { name: title, state: "trashed" });
      }
    },
  });
}
