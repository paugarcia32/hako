import { storeItemText } from "@hako/core/items";
import { indexNote } from "@hako/core/notes";
import {
  apiKeyRefPrefix,
  authSchema,
  createStore,
  type Db,
  type FeedEntryRow,
  fetchItemJobType,
  type ItemRow,
  type ItemStatus,
  type ItemType,
  type Repositories,
  type Store,
  userNoteAuthor,
  userRef,
} from "@hako/db";
import { articleMarkdown, title, vocabulary, words } from "./library-text.js";
import type { LibraryProfile } from "./models/library-profile.js";
import type { NewId } from "./models/new-id.js";
import type { Random } from "./models/random.js";
import type { SeedItemInput } from "./models/seed-item-input.js";
import type { SeedItemsContext } from "./models/seed-items-context.js";
import type { SeedLibraryOptions } from "./models/seed-library-options.js";
import type { SeededItem } from "./models/seeded-item.js";
import { orderedId } from "./ordered-id.js";
import { createRandom } from "./random.js";

export const libraryNow = new Date("2026-11-01T12:00:00.000Z");
export const benchUserId = "bench-user";
export const otherUserId = "other-user";

const day = 86_400_000;
const batchSize = 1_000;
const sessionGapMs = 30 * 60_000;
const itemTypes: readonly ItemType[] = [
  "article",
  "article",
  "article",
  "article",
  "link",
  "link",
  "link",
  "video",
  "video",
  "post",
  "file",
];
const sites = vocabulary
  .slice(0, 400)
  .map((w, i) => (i % 3 === 0 ? `${w}.com` : i % 3 === 1 ? `blog.${w}.org` : `${w}.dev`));

// The measured library, then another user's library of the same size, so plans and timings
// see an instance with more than one library.
export function seedLibraries(
  db: Db,
  profile: LibraryProfile,
  report: (message: string) => void = () => {},
): void {
  seedLibrary(db, profile, { userId: benchUserId, seed: 1 }, report);
  seedLibrary(db, profile, { userId: otherUserId, seed: 2, firstSequence: 2 ** 40 }, report);
}

export function seedLibrary(
  db: Db,
  profile: LibraryProfile,
  { userId, seed, firstSequence = 0 }: SeedLibraryOptions,
  report: (message: string) => void = () => {},
): void {
  const random = createRandom(seed);
  db.insert(authSchema.user)
    .values({ id: userId, name: userId, email: `${userId}@example.com` })
    .run();
  const store = createStore(db, { kind: "user", userId });
  let sequence = firstSequence;
  const newId: NewId = (at) => orderedId(at, sequence++);

  const start = new Date(libraryNow.getTime() - profile.years * 365 * day);
  const projectIds = seedProjects(store, profile, start, newId);
  const tagIds = seedTags(store, random, profile, start, newId);
  seedSmartViews(store, profile, start, newId);
  const items = seedItems(store, random, profile, { start, projectIds, tagIds, newId, report });
  report("operations");
  seedUserOperations(store, random, profile, items, newId);
  report("trash");
  seedDeletions(store, random, profile, items, newId);
  report("feeds");
  seedFeeds(store, random, profile, start, newId);
  report("jobs");
  seedJobs(store, random, profile, items, newId);
}

function seedProjects(store: Store, profile: LibraryProfile, at: Date, newId: NewId) {
  return store.transaction((repos) =>
    Array.from({ length: profile.projects }, (_, position) => {
      const id = newId(at);
      repos.projects.insert({
        id,
        name: `${vocabulary[position * 7] ?? "project"} ${position + 1}`,
        color: "neutral",
        icon: "dot",
        position,
        createdAt: at,
        updatedAt: at,
      });
      return id;
    }),
  );
}

function seedTags(store: Store, random: Random, profile: LibraryProfile, at: Date, newId: NewId) {
  return store.transaction((repos) =>
    Array.from({ length: profile.tags }, (_, n) => {
      const id = newId(at);
      const byAgent = random.chance(0.1);
      repos.tags.insert({
        id,
        name: `${vocabulary[n * 3 + 1] ?? "tag"}-${n}`,
        createdBy: byAgent ? `${apiKeyRefPrefix}k${random.int(1, profile.agentKeys)}` : userRef,
        status: byAgent && random.chance(0.4) ? "suggested" : "confirmed",
        createdAt: at,
        updatedAt: at,
      });
      return id;
    }),
  );
}

function seedSmartViews(store: Store, profile: LibraryProfile, at: Date, newId: NewId) {
  const queries = [
    "is:inbox",
    "type:video",
    "is:limited",
    "untagged",
    "type:article is:inbox",
    "is:archived",
    "type:post",
    "type:file",
  ];
  store.transaction((repos) => {
    for (let position = 0; position < profile.smartViews; position++) {
      repos.smartViews.insert({
        id: newId(at),
        name: `View ${position + 1}`,
        query: queries[position % queries.length] ?? "is:inbox",
        icon: "dot",
        color: "neutral",
        layout: "list",
        sort: "newest",
        groupBy: "none",
        position,
        createdAt: at,
        updatedAt: at,
      });
    }
  });
}

function statusOf(random: Random, age: number): ItemStatus {
  if (random.chance(age < 0.02 ? 0.6 : 0.08)) return "inbox";
  return random.chance(0.4) ? "archived" : "read";
}

function seedItems(
  store: Store,
  random: Random,
  profile: LibraryProfile,
  context: SeedItemsContext,
): SeededItem[] {
  const { start, projectIds, tagIds, newId, report } = context;
  const span = libraryNow.getTime() - start.getTime();
  const items: SeededItem[] = [];
  for (let from = 0; from < profile.items; from += batchSize) {
    store.transaction((repos) => {
      for (let n = from; n < Math.min(from + batchSize, profile.items); n++) {
        const createdAt = new Date(start.getTime() + Math.floor((n / profile.items) * span));
        const age = 1 - n / profile.items;
        const id = newId(createdAt);
        seedItem(repos, random, { id, n, createdAt, age, projectIds, tagIds, profile });
        items.push({ id, createdAt });
      }
    });
    if ((from + batchSize) % 10_000 === 0) report(`${from + batchSize} items`);
  }
  return items;
}

function seedItem(repos: Repositories, random: Random, item: SeedItemInput): void {
  const { id, n, createdAt, age, projectIds, tagIds, profile } = item;
  const type = random.pick(itemTypes);
  const status = statusOf(random, age);
  const byAgent = random.chance(0.08);
  const agentKey = `k${random.int(1, profile.agentKeys)}`;
  const createdBy = byAgent ? `${apiKeyRefPrefix}${agentKey}` : userRef;
  const site = sites[random.skewedIndex(sites.length)] ?? "example.com";
  const url =
    type === "file"
      ? undefined
      : type === "video"
        ? `https://youtube.com/watch?v=${n.toString(36)}`
        : type === "post"
          ? `https://reddit.com/r/${random.pick(vocabulary.slice(0, 50))}/comments/${n.toString(36)}`
          : `https://${site}/${words(random, 3).replaceAll(" ", "-")}-${n}`;
  const fetchStatus =
    type === "file"
      ? "ok"
      : age < 0.0005
        ? "pending"
        : random.pick([
            "ok",
            "ok",
            "ok",
            "ok",
            "ok",
            "ok",
            "ok",
            "ok",
            "ok",
            "ok",
            "ok",
            "ok",
            "ok",
            "ok",
            "ok",
            "ok",
            "limited",
            "failed",
            "skipped",
          ] as const);
  const fetched = fetchStatus === "ok" || fetchStatus === "limited";
  const itemTitle = title(random);
  const readAt =
    status === "inbox" ? undefined : new Date(createdAt.getTime() + random.int(1, 30) * day);
  const row: ItemRow = {
    id,
    title: url && !fetched ? url : itemTitle,
    titleSource: fetched ? "extracted" : "default",
    type: type === "file" ? "file" : fetched ? type : "link",
    status,
    createdBy,
    fetchStatus,
    createdAt,
    updatedAt: createdAt,
  };
  if (url) {
    row.url = url;
    row.urlNormalized = url;
  }
  if (random.chance(0.65)) row.projectId = projectIds[random.skewedIndex(projectIds.length)];
  if (readAt) row.readAt = readAt;
  if (status === "archived") row.archivedAt = readAt ?? createdAt;
  repos.items.insert(row);

  if (type === "file") {
    const assetId = `${id}-file`;
    repos.assets.insert({
      id: assetId,
      itemId: id,
      kind: "file",
      source: "user",
      mimeType: "application/pdf",
      bytes: random.int(50_000, 20_000_000),
      sha256: assetId.replaceAll("-", "").padEnd(64, "0"),
      fileKind: "pdf",
      pageCount: random.int(1, 300),
      createdAt,
    });
    repos.items.setFile(id, assetId, createdAt);
  } else if (fetched) {
    repos.items.saveFetchResult(id, {
      title: itemTitle,
      titleSource: "extracted",
      type,
      fetchStatus,
      fetchedVia: type === "post" ? "reddit" : type === "video" ? "oembed" : "page",
      fetchedAt: createdAt,
      updatedAt: createdAt,
      siteName: type === "video" ? "YouTube" : type === "post" ? "Reddit" : site,
      description: words(random, random.int(8, 30)),
      language: "en",
      ...(type === "video" ? { durationSeconds: random.int(60, 7200) } : {}),
      ...(random.chance(0.5) ? { author: title(random) } : {}),
      ...(random.chance(0.6)
        ? { publishedAt: new Date(createdAt.getTime() - random.int(0, 900) * day) }
        : {}),
    });
    const wordCount =
      type === "article" && fetchStatus === "ok"
        ? Math.round(Math.min(15_000, Math.max(150, random.logNormal(1200, 0.8))))
        : type === "post"
          ? Math.round(Math.min(2_000, Math.max(20, random.logNormal(250, 0.7))))
          : 0;
    if (wordCount > 0) {
      storeItemText(repos, id, {
        contentMd: articleMarkdown(random, wordCount),
        wordCount,
        extractedAt: createdAt,
      });
    }
  }

  if (random.chance(0.8)) {
    const tags = new Set(
      Array.from(
        { length: random.int(1, 5) },
        () => tagIds[random.skewedIndex(tagIds.length)] ?? "",
      ),
    );
    repos.items.setTags(id, [...tags], createdAt);
  }

  if (random.chance(0.06)) {
    const note = { id: `${id}-note`, itemId: id, bodyMd: words(random, random.int(20, 200)) };
    repos.notes.insert({ ...note, author: userNoteAuthor, createdAt, updatedAt: createdAt });
    indexNote(repos, note);
  }

  if (byAgent) {
    const operationId = `${id}-op`;
    repos.operations.insert(
      {
        id: operationId,
        actor: createdBy,
        actorName: `Agent ${agentKey}`,
        label: "Saved 1 item",
        createdAt,
      },
      sessionGapMs,
    );
    repos.activity.insert({
      id: `${id}-act`,
      action: "item.created",
      targetKind: "item",
      targetId: id,
      data: {},
      operationId,
      createdAt,
    });
    if (random.chance(0.3)) {
      const note = {
        id: `${id}-agent-note`,
        itemId: id,
        bodyMd: words(random, random.int(30, 300)),
      };
      repos.notes.insert({
        ...note,
        author: createdBy,
        authorName: `Agent ${agentKey}`,
        createdAt,
        updatedAt: createdAt,
      });
      indexNote(repos, note);
    }
  }
}

function seedUserOperations(
  store: Store,
  random: Random,
  profile: LibraryProfile,
  items: SeededItem[],
  newId: NewId,
) {
  const changes = Array.from({ length: profile.userOperations }, () => {
    const item = items[random.int(0, items.length - 1)] as SeededItem;
    const at = new Date(
      Math.min(libraryNow.getTime(), item.createdAt.getTime() + random.int(0, 60) * day),
    );
    return { item, at };
  }).sort((a, b) => a.at.getTime() - b.at.getTime());
  for (let from = 0; from < changes.length; from += batchSize) {
    store.transaction((repos) => {
      for (const { item, at } of changes.slice(from, from + batchSize)) {
        const operationId = newId(at);
        repos.operations.insert(
          { id: operationId, actor: userRef, label: "Edited 1 item", createdAt: at },
          sessionGapMs,
        );
        repos.activity.insert({
          id: newId(at),
          action: "item.updated",
          targetKind: "item",
          targetId: item.id,
          data: {},
          operationId,
          createdAt: at,
        });
      }
    });
  }
}

function seedDeletions(
  store: Store,
  random: Random,
  profile: LibraryProfile,
  items: SeededItem[],
  newId: NewId,
) {
  const trashed = new Set<string>();
  const times = Array.from(
    { length: profile.deletions },
    () => libraryNow.getTime() - random.int(0, 365) * day,
  ).sort((a, b) => a - b);
  store.transaction((repos) => {
    for (const time of times) {
      const at = new Date(time);
      const ids = Array.from(
        { length: random.int(1, 3) },
        () => items[random.int(0, items.length - 1)] as SeededItem,
      )
        .filter((item) => item.createdAt < at && !trashed.has(item.id))
        .map((item) => item.id);
      if (ids.length === 0) continue;
      const operationId = newId(at);
      const deletionId = newId(at);
      repos.operations.insert(
        { id: operationId, actor: userRef, label: `Moved ${ids.length} to trash`, createdAt: at },
        sessionGapMs,
      );
      repos.trash.insertDeletion({ id: deletionId, kind: "items", operationId, createdAt: at });
      for (const id of repos.trash.trash(ids, deletionId, at)) {
        trashed.add(id);
        repos.activity.insert({
          id: newId(at),
          action: "item.deleted",
          targetKind: "item",
          targetId: id,
          data: { deletionId },
          operationId,
          createdAt: at,
        });
      }
    }
  });
}

function seedFeeds(
  store: Store,
  random: Random,
  profile: LibraryProfile,
  start: Date,
  newId: NewId,
) {
  for (let f = 0; f < profile.feeds; f++) {
    store.transaction((repos) => {
      const feedId = newId(start);
      const site = sites[f] ?? "example.com";
      repos.feeds.insert({
        id: feedId,
        url: `https://${site}/feed.xml`,
        siteUrl: `https://${site}/`,
        kind: "rss",
        title: title(random),
        destination: "feeds",
        nextFetchAt: libraryNow,
        lastFetchedAt: libraryNow,
        lastSuccessAt: libraryNow,
        consecutiveFailures: 0,
        createdBy: userRef,
        createdAt: start,
        updatedAt: start,
      });
      const entries: FeedEntryRow[] = Array.from({ length: profile.entriesPerFeed }, (_, e) => {
        const publishedAt = new Date(
          libraryNow.getTime() - (profile.entriesPerFeed - e) * day * random.next(),
        );
        const url = `https://${site}/posts/${e}`;
        const outcome = random.pick(["none", "none", "none", "none", "dismissed"] as const);
        const entry: FeedEntryRow = {
          id: newId(publishedAt),
          feedId,
          guid: url,
          url,
          urlNormalized: url,
          title: title(random),
          summaryMd: words(random, random.int(20, 80)),
          publishedAt,
          fetchedAt: publishedAt,
          outcome,
          lastSeenAt: libraryNow,
        };
        if (random.chance(0.6)) entry.readAt = publishedAt;
        if (outcome !== "none") entry.outcomeAt = publishedAt;
        return entry;
      });
      repos.feedEntries.insert(entries);
    });
  }
}

function seedJobs(
  store: Store,
  random: Random,
  profile: LibraryProfile,
  items: SeededItem[],
  newId: NewId,
) {
  const targets = items.slice(-profile.jobs);
  for (let from = 0; from < targets.length; from += batchSize) {
    store.transaction((repos) => {
      for (const item of targets.slice(from, from + batchSize)) {
        const at = item.createdAt;
        const id = newId(at);
        repos.jobs.insert({
          id,
          type: fetchItemJobType,
          payload: { itemId: item.id },
          target: { kind: "item", id: item.id },
          maxAttempts: 3,
          runAt: at,
          createdAt: at,
        });
        const claimed = repos.jobs.claimNext([fetchItemJobType], at);
        if (!claimed) continue;
        const finishedAt = new Date(at.getTime() + random.int(500, 20_000));
        if (random.chance(0.04)) {
          repos.jobs.fail(
            claimed.id,
            { code: "fetch_http_4xx", message: "403 Forbidden" },
            finishedAt,
          );
        } else {
          repos.jobs.complete(claimed.id, finishedAt);
        }
      }
    });
  }
}
