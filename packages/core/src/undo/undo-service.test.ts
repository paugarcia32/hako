import { describe, expect, it } from "vitest";
import { activityActions } from "../activity/models/activity-action.js";
import { ConflictError, ForbiddenError, NotFoundError } from "../errors.js";
import { createItemService } from "../items/item-service.js";
import { trackOperations } from "../operations/operation-tracking.js";
import { createProjectService } from "../projects/project-service.js";
import { createSettingsService } from "../settings/settings-service.js";
import { createSmartViewService } from "../smart-views/smart-view-service.js";
import { createTagService } from "../tags/tag-service.js";
import { createTestRuntime, keyActor, user } from "../testing/index.js";
import { createTrashService } from "../trash/trash-service.js";
import { inverses, notUndoable } from "./inverses.js";
import { createUndoService, undoWindowMs } from "./undo-service.js";

function setUp() {
  const runtime = createTestRuntime();
  const services = {
    items: createItemService(runtime),
    projects: createProjectService(runtime),
    tags: createTagService(runtime),
    views: createSmartViewService(runtime),
    trash: createTrashService(runtime),
    settings: createSettingsService(runtime),
    undo: createUndoService(runtime),
  };
  // Runs a mutation and returns the id of the operation it created.
  function op(work: () => unknown): string {
    const { operations } = trackOperations(work);
    const last = operations.at(-1);
    if (!last) throw new Error("The mutation created no operation");
    return last.id;
  }
  const tagId = (name: string) => runtime.store.tags.findByNames([name])[0]?.id ?? "";
  return { ...runtime, ...services, op, tagId };
}

type Ctx = ReturnType<typeof setUp>;

const agent = keyActor("reorganize", true);

function snapshot({ store }: Ctx) {
  return {
    items: store.items
      .list({ filters: [], sort: "newest", groupBy: "none", limit: 100 })
      .items.map(({ updatedAt: _u, readAt: _r, archivedAt: _a, ...item }) => item),
    trashed: store.trash.allItemIds().sort(),
    projects: store.projects.listWithCounts().map(({ updatedAt: _u, ...p }) => p),
    tags: store.tags.listWithStats().map(({ updatedAt: _u, lastUsedAt: _l, ...t }) => t),
    views: store.smartViews.list().map(({ updatedAt: _u, ...v }) => v),
    dismissals: store.tags.listDismissals(),
  };
}

type Case = { name: string; prepare?: (ctx: Ctx) => void; mutate: (ctx: Ctx) => string };

const cases: Case[] = [
  {
    name: "item.created",
    mutate: (c) => c.op(() => c.items.create(user, { url: "https://new.com", tags: ["fresh"] })),
  },
  {
    name: "item.updated (title, status, project, tags)",
    mutate: (c) => {
      const item = c.store.items.findByNormalizedUrl("https://b.com/");
      const project = c.projects.list()[0];
      return c.op(() =>
        c.items.update(user, item?.id ?? "", {
          title: "Renamed",
          status: "archived",
          project: { kind: "set", id: project?.id ?? "" },
          tags: ["rust", "go"],
        }),
      );
    },
  },
  { name: "item.deleted", mutate: (c) => c.op(() => c.trash.trash(user, itemIds(c))) },
  {
    name: "item.restored",
    prepare: (c) => c.trash.trash(user, itemIds(c)),
    mutate: (c) => c.op(() => c.trash.restore(user, { itemIds: itemIds(c, true) })),
  },
  {
    name: "item.restored by saving the URL again",
    prepare: (c) => c.trash.trash(user, itemIds(c)),
    mutate: (c) => c.op(() => c.items.create(user, { url: "https://a.com", tags: ["extra"] })),
  },
  { name: "project.created", mutate: (c) => c.op(() => c.projects.create(user, { name: "New" })) },
  {
    name: "project.renamed and its views rewritten",
    mutate: (c) =>
      c.op(() => c.projects.update(user, c.projects.list()[0]?.id ?? "", { name: "Ops" })),
  },
  {
    name: "project.updated",
    mutate: (c) =>
      c.op(() => c.projects.update(user, c.projects.list()[0]?.id ?? "", { description: "d" })),
  },
  {
    name: "project.deleted",
    mutate: (c) => c.op(() => c.projects.delete(user, c.projects.list()[0]?.id ?? "", "keep")),
  },
  {
    name: "tag.renamed and its views rewritten",
    mutate: (c) => c.op(() => c.tags.update(user, c.tagId("rust"), { name: "rustlang" })),
  },
  {
    name: "tag.updated",
    mutate: (c) => c.op(() => c.tags.update(user, c.tagId("rust"), { description: "d" })),
  },
  { name: "tag.deleted", mutate: (c) => c.op(() => c.tags.delete(user, [c.tagId("rust")])) },
  {
    name: "tag.deleted in bulk",
    mutate: (c) => c.op(() => c.tags.delete(user, [c.tagId("rust"), c.tagId("ux")])),
  },
  { name: "tag.created", mutate: (c) => c.op(() => c.tags.create(user, { name: "Fresh" })) },
  {
    name: "tag.merged with its views rewritten and the target accepted",
    prepare: (c) => {
      c.items.create(agent, { url: "https://c.com", tags: ["rusty"] });
      c.tags.update(user, c.tagId("ux"), { description: "Design" });
    },
    mutate: (c) =>
      c.op(() =>
        c.tags.merge(user, {
          sourceIds: [c.tagId("rust"), c.tagId("ux")],
          targetId: c.tagId("rusty"),
        }),
      ),
  },
  {
    name: "tag.accepted",
    prepare: (c) => c.items.create(agent, { url: "https://c.com", tags: ["k8s", "ml"] }),
    mutate: (c) => c.op(() => c.tags.accept(user, [c.tagId("k8s"), c.tagId("ml")])),
  },
  {
    name: "tag.accepted by assigning it",
    prepare: (c) => c.items.create(agent, { url: "https://c.com", tags: ["k8s"] }),
    mutate: (c) => {
      const item = c.store.items.findByNormalizedUrl("https://a.com/");
      return c.op(() => c.items.update(user, item?.id ?? "", { tags: ["rust", "K8S"] }));
    },
  },
  {
    name: "tag.rejected",
    prepare: (c) => c.items.create(agent, { url: "https://c.com", tags: ["k8s"] }),
    mutate: (c) => c.op(() => c.tags.reject(user, [c.tagId("k8s")])),
  },
  {
    name: "tag.duplicate_dismissed",
    mutate: (c) => c.op(() => c.tags.dismissDuplicate(user, [c.tagId("rust"), c.tagId("ux")])),
  },
  {
    name: "smart_view.created",
    mutate: (c) => c.op(() => c.views.create(user, { name: "New", query: "tag:x" })),
  },
  {
    name: "smart_view.updated",
    mutate: (c) =>
      c.op(() =>
        c.views.update(user, c.views.list()[0]?.id ?? "", {
          name: "Z",
          color: "teal",
          sort: "oldest",
        }),
      ),
  },
  {
    name: "smart_view.deleted",
    mutate: (c) => c.op(() => c.views.delete(user, c.views.list()[0]?.id ?? "")),
  },
  {
    name: "smart_view.reordered",
    mutate: (c) =>
      c.op(() =>
        c.views.reorder(
          user,
          c.views
            .list()
            .map((v) => v.id)
            .reverse(),
        ),
      ),
  },
];

function itemIds(c: Ctx, trashed = false): string[] {
  return trashed
    ? c.store.trash.allItemIds()
    : c.store.items
        .list({ filters: [], sort: "newest", groupBy: "none", limit: 100 })
        .items.map((i) => i.id);
}

function seed(c: Ctx) {
  const project = c.projects.create(user, { name: "Infra" });
  c.items.create(user, { url: "https://a.com", tags: ["rust"], projectId: project.id });
  c.items.create(user, { url: "https://b.com", tags: ["rust", "ux"] });
  c.views.create(user, { name: "Rusty", query: "tag:rust project:infra" });
  c.views.create(user, { name: "Second", query: "is:untagged" });
}

describe("undoService.undo", () => {
  it.each(cases)("puts everything back after $name", ({ prepare, mutate }) => {
    const ctx = setUp();
    seed(ctx);
    prepare?.(ctx);
    ctx.advance();
    const before = snapshot(ctx);
    const operationId = mutate(ctx);
    ctx.advance();
    expect(snapshot(ctx)).not.toEqual(before);

    ctx.undo.undo(user, operationId);

    expect(snapshot(ctx)).toEqual(before);
  });

  it("has an inverse, or an explicit not-undoable entry, for every activity action", () => {
    for (const action of activityActions) expect(inverses[action]).toBeDefined();
    expect(activityActions.filter((action) => inverses[action] === notUndoable).sort()).toEqual([
      "export.created",
      "feed.unsubscribed",
      "import.completed",
      "import.started",
      "item.fields_reset",
      "item.refetch_requested",
      "job.cancelled",
      "job.dismissed",
      "job.retried",
      "settings.updated",
      "trash.purged",
    ]);
  });

  it("brings back a merged tag with its id, links and their dates", () => {
    const ctx = setUp();
    seed(ctx);
    const rust = ctx.tagId("rust");
    const links = ctx.store.tags.listLinks(rust);
    ctx.advance();
    const merge = ctx.op(() =>
      ctx.tags.merge(user, { sourceIds: [rust], targetId: ctx.tagId("ux") }),
    );

    ctx.undo.undo(user, merge);

    expect(ctx.store.tags.listLinks(rust)).toEqual(links);
    expect(ctx.store.tags.findById(rust)?.name).toBe("rust");
  });

  it("refuses to undo a merge when a source name was taken again", () => {
    const ctx = setUp();
    seed(ctx);
    const merge = ctx.op(() =>
      ctx.tags.merge(user, { sourceIds: [ctx.tagId("rust")], targetId: ctx.tagId("ux") }),
    );
    ctx.tags.create(user, { name: "Rust" });

    expect(() => ctx.undo.undo(user, merge)).toThrow(
      expect.objectContaining({ code: "undo_conflict" }),
    );
  });

  it("records the undo as its own operation pointing at the original", () => {
    const ctx = setUp();
    seed(ctx);
    const original = ctx.op(() => ctx.trash.trash(user, itemIds(ctx)));

    const undoId = ctx.undo.undo(user, original);

    expect(ctx.store.operations.findById(undoId)).toMatchObject({
      undoesOperationId: original,
      label: "Undid: Deleted 2 items",
    });
    expect(ctx.store.operations.findById(original)?.undoneAt).toBeInstanceOf(Date);
  });

  it("reverts the rows of an operation in reverse order", () => {
    const ctx = setUp();
    seed(ctx);
    const rename = ctx.op(() => ctx.tags.update(user, ctx.tagId("rust"), { name: "rustlang" }));
    const actions = ctx.store.activity.listForOperation(rename).map((r) => r.action);
    expect(actions).toEqual(["smart_view.updated", "tag.renamed"]);

    const undoId = ctx.undo.undo(user, rename);

    expect(ctx.store.activity.listForOperation(undoId).map((r) => r.action)).toEqual([
      "tag.renamed",
      "smart_view.updated",
    ]);
  });

  it("still undoes a tag rename after an item with that tag was edited", () => {
    const ctx = setUp();
    seed(ctx);
    const rename = ctx.op(() => ctx.tags.update(user, ctx.tagId("rust"), { name: "rustlang" }));
    const item = ctx.store.items.findByNormalizedUrl("https://b.com/");
    ctx.items.update(user, item?.id ?? "", { title: "Edited" });

    ctx.undo.undo(user, rename);

    expect(ctx.store.items.findById(item?.id ?? "")).toMatchObject({
      title: "Edited",
      tags: ["rust", "ux"],
    });
  });

  it("refuses with undo_conflict and changes nothing when a target changed since", () => {
    const ctx = setUp();
    seed(ctx);
    const rename = ctx.op(() => ctx.tags.update(user, ctx.tagId("rust"), { name: "rustlang" }));
    ctx.tags.update(user, ctx.tagId("rustlang"), { name: "rusty" });
    const before = snapshot(ctx);

    expect(() => ctx.undo.undo(user, rename)).toThrow(
      expect.objectContaining({
        code: "undo_conflict",
        details: expect.objectContaining({ targetKind: "tag" }),
      }),
    );
    expect(snapshot(ctx)).toEqual(before);
    expect(ctx.store.operations.findById(rename)?.undoneAt).toBeUndefined();
  });

  it("refuses an item change when the field was edited again", () => {
    const ctx = setUp();
    seed(ctx);
    const item = ctx.store.items.findByNormalizedUrl("https://a.com/");
    const archive = ctx.op(() => ctx.items.update(user, item?.id ?? "", { status: "archived" }));
    ctx.items.update(user, item?.id ?? "", { status: "read" });

    expect(() => ctx.undo.undo(user, archive)).toThrow(ConflictError);
  });

  it("undoes an operation only once and never an undo", () => {
    const ctx = setUp();
    seed(ctx);
    const original = ctx.op(() => ctx.trash.trash(user, itemIds(ctx)));
    const undoId = ctx.undo.undo(user, original);

    expect(() => ctx.undo.undo(user, original)).toThrow(
      expect.objectContaining({ code: "already_undone" }),
    );
    expect(() => ctx.undo.undo(user, undoId)).toThrow(
      expect.objectContaining({ code: "undo_not_supported" }),
    );
  });

  it("refuses operations older than an hour", () => {
    const ctx = setUp();
    seed(ctx);
    const original = ctx.op(() => ctx.trash.trash(user, itemIds(ctx)));
    ctx.advance(undoWindowMs + 1);

    expect(() => ctx.undo.undo(user, original)).toThrow(
      expect.objectContaining({ code: "undo_expired" }),
    );
  });

  it("is for the web session, on its own operations and agents' ones", () => {
    const ctx = setUp();
    seed(ctx);
    const byUser = ctx.op(() => ctx.trash.trash(user, itemIds(ctx)));
    const byFeed = ctx.op(() =>
      ctx.items.create({ kind: "feed", id: "feed-1" }, { url: "https://feed.example" }),
    );

    expect(() => ctx.undo.undo(keyActor("reorganize", true), byUser)).toThrow(ForbiddenError);
    expect(() => ctx.undo.undo(user, byFeed)).toThrow(
      expect.objectContaining({ code: "undo_not_allowed" }),
    );
    expect(() => ctx.undo.undo(user, "missing")).toThrow(NotFoundError);
  });

  it("undoes an agent's operation at any age", () => {
    const ctx = setUp();
    seed(ctx);
    const item = ctx.store.items.findByNormalizedUrl("https://b.com/");
    const byKey = ctx.op(() => ctx.items.update(agent, item?.id ?? "", { title: "Agent title" }));
    ctx.advance(2 * 24 * undoWindowMs);

    ctx.undo.undo(user, byKey);

    expect(ctx.store.items.findById(item?.id ?? "")?.title).not.toBe("Agent title");
  });

  it("moves an item an agent saved to the trash instead of deleting it", () => {
    const ctx = setUp();
    const save = ctx.op(() =>
      ctx.items.create(keyActor("add"), { url: "https://agent.example", tags: ["found"] }),
    );
    const id = ctx.store.items.findByNormalizedUrl("https://agent.example/")?.id ?? "";
    ctx.advance(3 * undoWindowMs);

    ctx.undo.undo(user, save);

    expect(ctx.store.items.findById(id)).toBeUndefined();
    expect(ctx.store.trash.allItemIds()).toEqual([id]);
    expect(ctx.store.tags.findByNames(["found"])).toHaveLength(1);
  });

  it("keeps an item an agent saved when something changed it since", () => {
    const ctx = setUp();
    const save = ctx.op(() => ctx.items.create(keyActor("add"), { url: "https://agent.example" }));
    const id = ctx.store.items.findByNormalizedUrl("https://agent.example/")?.id ?? "";
    ctx.advance();
    ctx.items.update(user, id, { tags: ["mine"] });
    const before = snapshot(ctx);

    expect(() => ctx.undo.undo(user, save)).toThrow(
      expect.objectContaining({ code: "undo_conflict" }),
    );
    expect(snapshot(ctx)).toEqual(before);
  });

  it("trashes an agent's item again once the later change was undone", () => {
    const ctx = setUp();
    const save = ctx.op(() => ctx.items.create(keyActor("add"), { url: "https://agent.example" }));
    const id = ctx.store.items.findByNormalizedUrl("https://agent.example/")?.id ?? "";
    ctx.advance();
    const tagging = ctx.op(() => ctx.items.update(user, id, { tags: ["mine"] }));
    ctx.undo.undo(user, tagging);

    ctx.undo.undo(user, save);

    expect(ctx.store.trash.allItemIds()).toEqual([id]);
  });

  it("refuses operations that hold a change that can't be undone", () => {
    const ctx = setUp();
    const change = ctx.op(() => ctx.settings.update(user, { trashRetention: 7 }));

    expect(() => ctx.undo.undo(user, change)).toThrow(
      expect.objectContaining({ code: "not_undoable" }),
    );
  });
});
