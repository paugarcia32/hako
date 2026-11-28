import { describe, expect, it } from "vitest";
import { ForbiddenError, NotFoundError } from "../errors.js";
import { createItemService } from "../items/item-service.js";
import { createProjectService } from "../projects/project-service.js";
import { createSettingsService } from "../settings/settings-service.js";
import { createTestRuntime, keyActor, user } from "../testing/index.js";
import { createTrashService } from "./trash-service.js";

const day = 24 * 60 * 60 * 1000;

function setUp() {
  const runtime = createTestRuntime();
  const items = createItemService(runtime);
  const save = (n: number, extra: { tags?: string[]; projectId?: string } = {}) =>
    items.create(user, { url: `https://example.com/${n}`, ...extra }).item;
  return {
    ...runtime,
    items,
    save,
    trash: createTrashService(runtime),
    projects: createProjectService(runtime),
    settings: createSettingsService(runtime),
  };
}

describe("trashService.trash", () => {
  it("moves one or many items into one deletion and keeps everything else on them", () => {
    const { save, trash, items, store, projects } = setUp();
    const project = projects.create(user, { name: "Infra" });
    const a = save(1, { tags: ["rust"], projectId: project.id });
    const b = save(2);
    items.update(user, b.id, { status: "archived" });
    store.itemContent.upsert({
      itemId: a.id,
      contentMd: "body",
      wordCount: 1,
      extractedAt: new Date(),
    });

    const result = trash.trash(user, [a.id, b.id, "unknown"]);

    expect(result.trashed).toEqual([a.id, b.id]);
    expect(result.ignored).toEqual(["unknown"]);
    expect(store.items.findById(a.id)).toBeUndefined();
    const [trashedA, trashedB] = [store.trash.findItem(a.id), store.trash.findItem(b.id)];
    expect(trashedA).toMatchObject({
      deletionId: result.deletionId,
      tags: ["rust"],
      project: { id: project.id, name: "Infra" },
    });
    expect(trashedB).toMatchObject({ deletionId: result.deletionId, status: "archived" });
    expect(store.itemContent.find(a.id)?.contentMd).toBe("body");
  });

  it("ignores items already in the trash and creates no deletion for them", () => {
    const { save, trash } = setUp();
    const a = save(1);
    const first = trash.trash(user, [a.id]);

    const second = trash.trash(user, [a.id]);

    expect(second).toEqual({ trashed: [], ignored: [a.id] });
    expect(trash.trashOne(user, a.id)).toBe(first.deletionId);
  });

  it("records one deletion row and an item.deleted row per item in one operation", () => {
    const { save, trash, store } = setUp();
    const a = save(1);
    const b = save(2);

    const { deletionId } = trash.trash(user, [a.id, b.id]);

    const deleted = store.activity.list().filter((r) => r.action === "item.deleted");
    expect(deleted.map((r) => [r.targetId, r.data])).toEqual([
      [a.id, { deletionId }],
      [b.id, { deletionId }],
    ]);
    const deletion = store.trash.findDeletion(deletionId ?? "");
    expect(deletion).toMatchObject({ kind: "items", actor: "user" });
    expect(store.operations.findById(deletion?.operationId ?? "")?.label).toBe("Deleted 2 items");
  });

  it("answers 404 for an unknown item on the single route", () => {
    const { trash } = setUp();

    expect(() => trash.trashOne(user, "missing")).toThrow(NotFoundError);
  });

  it("needs reorganize and Can delete for API keys", () => {
    const { save, trash } = setUp();
    const a = save(1);

    expect(() => trash.trashOne(keyActor("reorganize"), a.id)).toThrow(ForbiddenError);
    expect(() => trash.trashOne(keyActor("add", true), a.id)).toThrow(ForbiddenError);
    expect(trash.trashOne(keyActor("reorganize", true), a.id)).toEqual(expect.any(String));
  });
});

describe("trashService.restore", () => {
  it("restores a whole deletion, which then leaves the trash", () => {
    const { save, trash, store } = setUp();
    const ids = [save(1).id, save(2).id];
    const { deletionId = "" } = trash.trash(user, ids);

    expect(trash.restore(user, { deletionIds: [deletionId] })).toBe(2);

    expect(store.items.findByIds(ids)).toHaveLength(2);
    expect(trash.list(user).entries).toEqual([]);
  });

  it("restores single items and keeps the rest of their deletion", () => {
    const { save, trash, store } = setUp();
    const [a, b] = [save(1), save(2)];
    trash.trash(user, [a.id, b.id]);

    trash.restore(user, { itemIds: [a.id] });

    expect(store.items.findById(a.id)).toBeDefined();
    expect(trash.list(user).entries).toMatchObject([{ itemCount: 1, preview: [{ id: b.id }] }]);
  });

  it("enqueues the fetch again for an item that was still pending", () => {
    const { save, trash, enqueued } = setUp();
    const a = save(1);
    trash.trash(user, [a.id]);
    enqueued.length = 0;

    trash.restore(user, { itemIds: [a.id] });

    expect(enqueued.map((j) => j.payload)).toEqual([{ itemId: a.id }]);
  });

  it("needs the reorganize level", () => {
    const { save, trash } = setUp();
    const a = save(1);
    trash.trash(user, [a.id]);

    expect(() => trash.restore(keyActor("add"), { itemIds: [a.id] })).toThrow(ForbiddenError);
  });
});

describe("itemService.create with a URL in the trash", () => {
  it("restores the item and applies the new tags and project", () => {
    const { save, trash, items, projects, store } = setUp();
    const project = projects.create(user, { name: "Infra" });
    const a = save(1, { tags: ["old"] });
    trash.trash(user, [a.id]);

    const saved = items.create(keyActor("add"), {
      url: "https://example.com/1",
      tags: ["new"],
      projectId: project.id,
    });

    expect(saved).toMatchObject({ created: false, restoredFromTrash: true });
    expect(saved.item).toMatchObject({
      id: a.id,
      tags: ["new", "old"],
      project: { id: project.id },
    });
    expect(store.activity.list().find((r) => r.action === "item.restored")?.data).toMatchObject({
      reason: "resaved",
    });
  });
});

describe("trashService.purge", () => {
  it("deletes items for good, keeps the activity log and removes empty deletions", () => {
    const { save, trash, store } = setUp();
    const [a, b] = [save(1), save(2)];
    const { deletionId = "" } = trash.trash(user, [a.id, b.id]);
    store.itemContent.upsert({
      itemId: a.id,
      contentMd: "x",
      wordCount: 1,
      extractedAt: new Date(),
    });
    store.chunks.replaceForItem(a.id, [{ text: "x" }]);
    store.jobs.insert({
      id: "job-a",
      type: "index_item",
      payload: { itemId: a.id },
      target: { kind: "item", id: a.id },
      maxAttempts: 3,
      runAt: new Date(),
      createdAt: new Date(),
    });

    expect(trash.purge(user, { deletionIds: [deletionId] })).toBe(2);

    expect(store.trash.findItem(a.id)).toBeUndefined();
    expect(store.itemContent.find(a.id)).toBeUndefined();
    expect(store.chunks.listForItem(a.id)).toEqual([]);
    expect(store.jobs.findById("job-a")).toBeUndefined();
    expect(store.trash.findDeletion(deletionId)).toBeUndefined();
    expect(store.activity.list().map((r) => r.action)).toContain("item.created");
    expect(store.activity.list().at(-1)).toMatchObject({
      action: "trash.purged",
      data: { itemIds: [a.id, b.id], reason: "manual" },
    });
  });

  it("empties the whole trash", () => {
    const { save, trash, store } = setUp();
    trash.trash(user, [save(1).id]);
    trash.trash(user, [save(2).id]);

    expect(trash.empty(user)).toBe(2);
    expect(store.trash.countItems()).toBe(0);
    expect(store.activity.list().at(-1)?.data).toMatchObject({ reason: "empty" });
  });

  it("is web session only, like reading the trash", () => {
    const { save, trash } = setUp();
    const a = save(1);
    trash.trash(user, [a.id]);
    const key = keyActor("reorganize", true);

    expect(() => trash.purge(key, { itemIds: [a.id] })).toThrow(ForbiddenError);
    expect(() => trash.empty(key)).toThrow(ForbiddenError);
    expect(() => trash.list(key)).toThrow(ForbiddenError);
    expect(() => trash.getItem(key, a.id)).toThrow(ForbiddenError);
  });
});

describe("trashService.purgeExpired", () => {
  function trashedDaysAgo(days: number) {
    const ctx = setUp();
    const a = ctx.save(1);
    ctx.trash.trash(user, [a.id]);
    ctx.advance(days * day);
    return { ...ctx, a };
  }

  it("purges deletions older than the retention and keeps younger ones", () => {
    const young = trashedDaysAgo(29);
    expect(young.trash.purgeExpired()).toBe(0);

    const old = trashedDaysAgo(31);
    expect(old.trash.purgeExpired()).toBe(1);
    expect(old.store.trash.findItem(old.a.id)).toBeUndefined();
    expect(old.store.activity.list().at(-1)).toMatchObject({
      actor: "system",
      data: { reason: "retention" },
    });
  });

  it("never purges when the retention is never", () => {
    const { trash, settings, store, a } = trashedDaysAgo(400);
    settings.update(user, { trashRetention: "never" });

    expect(trash.purgeExpired()).toBe(0);
    expect(store.trash.findItem(a.id)).toBeDefined();
  });

  it("applies a lowered retention on the next run and tells how many items it will purge", () => {
    const { trash, settings, store, a } = trashedDaysAgo(10);
    expect(trash.purgeExpired()).toBe(0);
    expect(trash.countExpiring(user, 7)).toBe(1);

    settings.update(user, { trashRetention: 7 });

    expect(trash.purgeExpired()).toBe(1);
    expect(store.trash.findItem(a.id)).toBeUndefined();
  });

  it("gives each trash entry the date it will be purged", () => {
    const { save, trash, now } = setUp();
    trash.trash(user, [save(1).id]);

    expect(trash.list(user).entries[0]?.purgeAt).toEqual(new Date(now().getTime() + 30 * day));
  });
});
