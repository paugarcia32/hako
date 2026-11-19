import { describe, expect, it } from "vitest";
import { ForbiddenError, ValidationError } from "../errors.js";
import { createItemService } from "../items/item-service.js";
import { trackOperations } from "../operations/operation-tracking.js";
import { createTestRuntime, keyActor, user } from "../testing/index.js";
import { createTrashService } from "../trash/trash-service.js";
import { createUndoService } from "../undo/undo-service.js";
import { createProjectService } from "./project-service.js";

function setUp() {
  const runtime = createTestRuntime();
  const items = createItemService(runtime);
  const projects = createProjectService(runtime);
  const trash = createTrashService(runtime);
  const undo = createUndoService(runtime);
  let n = 0;
  const save = (projectId?: string, tags: string[] = []) =>
    items.create(user, { url: `https://example.com/${++n}`, tags, ...(projectId && { projectId }) })
      .item;
  const op = (work: () => unknown) => trackOperations(work).operations.at(-1)?.id ?? "";
  return { ...runtime, items, projects, trash, undo, save, op };
}

describe("projectService appearance and order", () => {
  it("gives new projects the least used color, the dot icon and the last position", () => {
    const { projects } = setUp();
    const a = projects.create(user, { name: "A" });
    const b = projects.create(user, { name: "B" });
    const c = projects.create(user, { name: "C", color: "slate", icon: "code" });
    const d = projects.create(user, { name: "D" });

    expect([a, b, c, d].map((p) => [p.color, p.icon, p.position])).toEqual([
      ["slate", "dot", 0],
      ["teal", "dot", 1],
      ["slate", "code", 2],
      ["sky", "dot", 3],
    ]);
  });

  it("edits color and icon and records only the changed fields", () => {
    const { projects, store } = setUp();
    const p = projects.create(user, { name: "A" });

    projects.update(user, p.id, { color: "rose", icon: "rocket", name: "A" });

    expect(store.activity.list().at(-1)?.data).toEqual({
      color: { from: "slate", to: "rose" },
      icon: { from: "dot", to: "rocket" },
    });
  });

  it("reorders with exactly the current set of ids", () => {
    const { projects } = setUp();
    const [a, b, c] = ["A", "B", "C"].map((name) => projects.create(user, { name }).id);

    expect(() => projects.reorder(user, [a ?? "", b ?? ""])).toThrow(ValidationError);
    expect(() => projects.reorder(user, [a ?? "", b ?? "", "x"])).toThrow(ValidationError);
    expect(projects.reorder(user, [c ?? "", a ?? "", b ?? ""]).map((p) => p.name)).toEqual([
      "C",
      "A",
      "B",
    ]);
  });

  it("compacts the positions of the remaining projects after a delete", () => {
    const { projects } = setUp();
    const [a, b] = ["A", "B", "C"].map((name) => projects.create(user, { name }).id);
    projects.delete(user, b ?? "", "keep");

    expect(projects.list().map((p) => [p.name, p.position])).toEqual([
      ["A", 0],
      ["C", 1],
    ]);
    expect(a).toBeDefined();
  });
});

describe("projectService.delete keeping the items", () => {
  it("trashes the project and unassigns its items without touching status or tags", () => {
    const { projects, items, store, save } = setUp();
    const p = projects.create(user, { name: "Infra" });
    const one = save(p.id, ["rust"]);
    const two = save(p.id);
    items.update(user, two.id, { status: "archived" });

    const result = projects.delete(user, p.id, "keep");

    expect(result).toEqual({ deletionId: expect.any(String), itemsUnassigned: 2 });
    expect(projects.list()).toEqual([]);
    expect(store.trash.findProject(p.id)).toMatchObject({ deletionId: result.deletionId });
    expect(store.items.findById(one.id)).toMatchObject({ tags: ["rust"], status: "inbox" });
    expect(store.items.findById(two.id)).toMatchObject({ status: "archived" });
    expect(store.items.findById(one.id)?.project).toBeUndefined();
  });

  it("writes one item.updated row per item and the project.deleted row in one operation", () => {
    const { projects, store, save } = setUp();
    const p = projects.create(user, { name: "Infra" });
    save(p.id);
    save(p.id);

    projects.delete(user, p.id, "keep");

    const rows = store.activity.list().slice(-3);
    expect(rows.map((r) => r.action)).toEqual(["item.updated", "item.updated", "project.deleted"]);
    expect(new Set(rows.map((r) => r.operationId)).size).toBe(1);
    expect(rows[0]?.data).toEqual({ projectId: { from: p.id }, reason: "project.deleted" });
  });

  it("assigns the restored project back only to items that still have no project", () => {
    const { projects, items, trash, store, save } = setUp();
    const p = projects.create(user, { name: "Infra" });
    const other = projects.create(user, { name: "Other" });
    const stays = save(p.id);
    const moved = save(p.id);
    const { deletionId } = projects.delete(user, p.id, "keep");
    items.update(user, moved.id, { project: { kind: "set", id: other.id } });

    trash.restore(user, { deletionIds: [deletionId] });

    expect(store.items.findById(stays.id)?.project?.id).toBe(p.id);
    expect(store.items.findById(moved.id)?.project?.id).toBe(other.id);
  });
});

describe("projectService.delete with the items", () => {
  it("trashes the project and its items of every status together", () => {
    const { projects, items, store, save } = setUp();
    const p = projects.create(user, { name: "Infra" });
    const other = projects.create(user, { name: "Other" });
    const inbox = save(p.id);
    const archived = save(p.id);
    items.update(user, archived.id, { status: "archived" });
    const elsewhere = save(other.id);

    const result = projects.delete(user, p.id, "delete");

    expect(result).toEqual({ deletionId: expect.any(String), itemsTrashed: 2 });
    for (const id of [inbox.id, archived.id]) {
      expect(store.trash.findItem(id)).toMatchObject({
        deletionId: result.deletionId,
        project: { id: p.id },
      });
    }
    expect(store.items.findById(elsewhere.id)).toBeDefined();
    expect(items.list({}).items.map((i) => i.id)).toEqual([elsewhere.id]);
    expect(store.trash.listDeletions({ limit: 5 }).deletions).toMatchObject([
      { id: result.deletionId, kind: "project", itemCount: 2, project: { name: "Infra" } },
    ]);
  });

  it("restores the whole entry with its items still assigned", () => {
    const { projects, trash, store, save } = setUp();
    const p = projects.create(user, { name: "Infra", color: "moss", icon: "code" });
    projects.create(user, { name: "Other" });
    const item = save(p.id);
    const { deletionId } = projects.delete(user, p.id, "delete");

    trash.restore(user, { deletionIds: [deletionId] });

    expect(projects.list().map((x) => [x.name, x.position, x.color, x.icon])).toEqual([
      ["Infra", 0, "moss", "code"],
      ["Other", 1, "slate", "dot"],
    ]);
    expect(store.items.findById(item.id)?.project?.id).toBe(p.id);
    expect(store.trash.listDeletions({ limit: 5 }).deletions).toEqual([]);
  });

  it("brings a single restored item back without its trashed project", () => {
    const { projects, trash, store, save } = setUp();
    const p = projects.create(user, { name: "Infra" });
    const item = save(p.id);
    projects.delete(user, p.id, "delete");

    trash.restore(user, { itemIds: [item.id] });

    expect(store.items.findById(item.id)).toBeDefined();
    expect(store.items.findById(item.id)?.project).toBeUndefined();
  });

  it("purges the project with its remaining items", () => {
    const { projects, trash, store, save } = setUp();
    const p = projects.create(user, { name: "Infra" });
    const item = save(p.id);
    const { deletionId } = projects.delete(user, p.id, "delete");

    trash.purge(user, { deletionIds: [deletionId] });

    expect(store.trash.findItem(item.id)).toBeUndefined();
    expect(store.trash.findProject(p.id)).toBeUndefined();
    expect(store.trash.findDeletion(deletionId)).toBeUndefined();
  });

  it("leaves the project and all its items intact when it fails halfway", () => {
    const { projects, store, save, db } = setUp();
    const p = projects.create(user, { name: "Infra" });
    const item = save(p.id);
    db.$client.exec(
      "CREATE TRIGGER fail_project_deleted BEFORE INSERT ON activity_log WHEN NEW.action = 'project.deleted' BEGIN SELECT RAISE(ABORT, 'boom'); END",
    );

    expect(() => projects.delete(user, p.id, "delete")).toThrow(/boom/);
    expect(projects.list().map((x) => x.id)).toEqual([p.id]);
    expect(store.items.findById(item.id)?.project?.id).toBe(p.id);
  });
});

describe("project names in the trash", () => {
  it("lets a new project reuse a trashed name and restores the old one as Name (2)", () => {
    const { projects, trash, store } = setUp();
    const old = projects.create(user, { name: "Infra" });
    const { deletionId } = projects.delete(user, old.id, "keep");
    projects.create(user, { name: "infra" });

    trash.restore(user, { deletionIds: [deletionId] });

    expect(
      projects
        .list()
        .map((p) => p.name)
        .sort(),
    ).toEqual(["Infra (2)", "infra"]);
    expect(store.activity.list().at(-1)).toMatchObject({
      action: "project.restored",
      data: { name: { from: "Infra", to: "Infra (2)" } },
    });
  });
});

describe("undoing project changes", () => {
  it.each(["keep", "delete"] as const)("undoes a delete in %s mode", (mode) => {
    const { projects, undo, store, save, op } = setUp();
    const p = projects.create(user, { name: "Infra" });
    const item = save(p.id, ["rust"]);

    undo.undo(
      user,
      op(() => projects.delete(user, p.id, mode)),
    );

    expect(projects.list().map((x) => x.id)).toEqual([p.id]);
    expect(store.items.findById(item.id)).toMatchObject({ project: { id: p.id }, tags: ["rust"] });
  });

  it("undoes a restore and a reorder", () => {
    const { projects, trash, undo, store, save, op } = setUp();
    const p = projects.create(user, { name: "Infra" });
    const q = projects.create(user, { name: "Other" });
    const item = save(p.id);
    const { deletionId } = projects.delete(user, p.id, "delete");

    undo.undo(
      user,
      op(() => trash.restore(user, { deletionIds: [deletionId] })),
    );
    expect(store.trash.findProject(p.id)).toBeDefined();
    expect(store.trash.findItem(item.id)?.project?.id).toBe(p.id);

    const r = projects.create(user, { name: "Third" });
    undo.undo(
      user,
      op(() => projects.reorder(user, [r.id, q.id])),
    );
    expect(projects.list().map((x) => x.name)).toEqual(["Other", "Third"]);
  });
});

describe("project permissions", () => {
  it("needs reorganize to edit and Can delete to delete", () => {
    const { projects } = setUp();
    const p = projects.create(keyActor("reorganize"), { name: "A" });

    expect(() => projects.create(keyActor("read"), { name: "B" })).toThrow(ForbiddenError);
    expect(projects.reorder(keyActor("reorganize"), [p.id])).toHaveLength(1);
    expect(() => projects.delete(keyActor("reorganize"), p.id, "keep")).toThrow(
      expect.objectContaining({ code: "delete_not_allowed" }),
    );
    expect(projects.delete(keyActor("reorganize", true), p.id, "delete")).toMatchObject({
      itemsTrashed: 0,
    });
  });
});
