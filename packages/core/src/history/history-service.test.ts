import { describe, expect, it } from "vitest";
import { activityActions } from "../activity/models/activity-action.js";
import type { Actor } from "../auth/models/actor.js";
import { ForbiddenError, NotFoundError } from "../errors.js";
import { createItemService } from "../items/item-service.js";
import { createNoteService } from "../notes/note-service.js";
import { trackOperations } from "../operations/operation-tracking.js";
import { createProjectService } from "../projects/project-service.js";
import { createSettingsService } from "../settings/settings-service.js";
import { createTestRuntime, insertApiKey, keyActor, user } from "../testing/index.js";
import { createTrashService } from "../trash/trash-service.js";
import { createUndoService } from "../undo/undo-service.js";
import { describers } from "./describers.js";
import { createHistoryService } from "./history-service.js";

const minute = 60_000;
const agent: Actor = {
  kind: "apiKey",
  id: "k1",
  name: "Claude",
  level: "reorganize",
  canDelete: true,
};

function setUp() {
  const runtime = createTestRuntime();
  insertApiKey(runtime.db, "k1", "Claude");
  const services = {
    history: createHistoryService(runtime),
    items: createItemService(runtime),
    notes: createNoteService(runtime),
    projects: createProjectService(runtime),
    settings: createSettingsService(runtime),
    trash: createTrashService(runtime),
    undo: createUndoService(runtime),
  };
  function op(work: () => unknown): string {
    const last = trackOperations(work).operations.at(-1);
    if (!last) throw new Error("The mutation created no operation");
    return last.id;
  }
  const save = (url: string, actor: Actor = agent) =>
    op(() => services.items.create(actor, { url }));
  const itemId = (url: string) =>
    runtime.store.items.findByNormalizedUrl(url)?.id ??
    runtime.store.trash.findItemByNormalizedUrl(url)?.id ??
    "";
  return { ...runtime, ...services, op, save, itemId };
}

describe("historyService.listAgents", () => {
  it("lists live keys, with or without history, and deleted keys that have history", () => {
    const ctx = setUp();
    insertApiKey(ctx.db, "k2", "Idle");
    ctx.save("https://a.com");
    ctx.save("https://b.com", { ...agent, id: "gone", name: "Old bot" });
    ctx.save("https://c.com", user);
    ctx.save("https://d.com", { kind: "feed", id: "f1" });
    ctx.advance(25 * 60 * minute);
    ctx.save("https://e.com");

    expect(ctx.history.listAgents(user)).toEqual([
      expect.objectContaining({ id: "k1", name: "Claude", deleted: false, recentActions: 1 }),
      expect.objectContaining({ id: "gone", name: "Old bot", deleted: true, recentActions: 0 }),
      { id: "k2", name: "Idle", deleted: false, recentActions: 0 },
    ]);
  });

  it("is for the web session only", () => {
    const ctx = setUp();
    expect(() => ctx.history.listAgents(agent)).toThrow(ForbiddenError);
  });
});

describe("historyService.listOperations", () => {
  it("groups operations in sessions and names what they changed", () => {
    const ctx = setUp();
    ctx.save("https://a.com");
    ctx.advance(10 * minute);
    ctx.save("https://b.com");
    ctx.advance(31 * minute);
    ctx.save("https://c.com");

    const page = ctx.history.listOperations(user, "k1");

    expect(page.agent.name).toBe("Claude");
    expect(page.operations.map((op) => [op.targets[0]?.name, op.session.size])).toEqual([
      ["c.com", 1],
      ["b.com", 2],
      ["a.com", 2],
    ]);
    expect(page.operations[0]?.targets[0]).toMatchObject({ type: "item", state: "live" });
  });

  it("regroups the history when the session gap changes", () => {
    const ctx = setUp();
    ctx.save("https://a.com");
    ctx.advance(45 * minute);
    ctx.save("https://b.com");
    ctx.settings.update(user, { agentSessionGapMinutes: 60 });

    const sessions = ctx.history.listOperations(user, "k1").operations.map((op) => op.session.id);

    expect(new Set(sessions).size).toBe(1);
  });

  it("pages with a cursor", () => {
    const ctx = setUp();
    for (let i = 0; i < 51; i++) ctx.save(`https://a.com/${i}`);

    const first = ctx.history.listOperations(user, "k1");
    const second = ctx.history.listOperations(user, "k1", first.nextCursor);

    expect(first.operations).toHaveLength(50);
    expect(second.operations).toHaveLength(1);
    expect(second.nextCursor).toBeUndefined();
  });

  it("refuses an unknown key", () => {
    const ctx = setUp();
    expect(() => ctx.history.listOperations(user, "nope")).toThrow(NotFoundError);
  });
});

describe("historyService.getOperation", () => {
  it("shows field, project and tag changes with the neighbours", () => {
    const ctx = setUp();
    const project = ctx.projects.create(user, { name: "Infra" });
    const first = ctx.save("https://a.com");
    const edit = ctx.op(() =>
      ctx.items.update(agent, ctx.itemId("https://a.com/"), {
        title: "Renamed",
        project: { kind: "set", id: project.id },
        tags: ["rust"],
      }),
    );
    const last = ctx.save("https://b.com");

    const detail = ctx.history.getOperation(user, edit);

    expect(detail.changes).toEqual([
      expect.objectContaining({
        kind: "fields",
        fields: [{ field: "title", from: "a.com", to: "Renamed" }],
      }),
      expect.objectContaining({ kind: "moved", to: expect.objectContaining({ name: "Infra" }) }),
      expect.objectContaining({ kind: "tags", added: ["rust"], removed: [], created: ["rust"] }),
    ]);
    expect(detail).toMatchObject({ olderId: first, newerId: last });
    expect(detail.operation.session).toMatchObject({ position: 2, size: 3 });
    expect(detail.undoBlockedReason).toBeUndefined();
  });

  it("shows a note's text, also once the note was deleted", () => {
    const ctx = setUp();
    ctx.save("https://a.com", user);
    const id = ctx.itemId("https://a.com/");
    const added = ctx.op(() => ctx.notes.addAgentNote(agent, id, "Read the intro"));
    const noteId = ctx.notes.list(id).agents[0]?.id ?? "";

    expect(ctx.history.getOperation(user, added).changes).toEqual([
      expect.objectContaining({ kind: "note", action: "added", text: "Read the intro" }),
    ]);

    ctx.notes.deleteAgentNote(user, id, noteId);
    expect(ctx.history.getOperation(user, added).changes).toEqual([
      expect.objectContaining({ kind: "note", action: "added", text: "Read the intro" }),
    ]);
  });

  it("marks trashed and purged targets", () => {
    const ctx = setUp();
    const save = ctx.save("https://a.com");
    const id = ctx.itemId("https://a.com/");
    ctx.trash.trash(user, [id]);

    expect(ctx.history.getOperation(user, save).changes[0]).toMatchObject({
      kind: "created",
      target: { id, state: "trashed" },
    });

    ctx.trash.purge(user, { itemIds: [id] });
    expect(ctx.history.getOperation(user, save).changes[0]).toMatchObject({
      target: { id, state: "missing", name: "Deleted item" },
    });
  });

  it("says when an operation was already undone or can't be undone", () => {
    const ctx = setUp();
    const save = ctx.save("https://a.com");
    ctx.save("https://b.com");
    const refetch = ctx.op(() => ctx.items.refetch(agent, ctx.itemId("https://b.com/")));
    ctx.undo.undo(user, save);

    expect(ctx.history.getOperation(user, save).undoBlockedReason).toBe("already_undone");
    expect(ctx.history.getOperation(user, refetch)).toMatchObject({
      undoBlockedReason: "not_undoable",
      changes: [expect.objectContaining({ kind: "summary", text: "Asked to fetch it again" })],
    });
  });

  it("does not show the user's operations", () => {
    const ctx = setUp();
    const mine = ctx.save("https://a.com", user);
    expect(() => ctx.history.getOperation(user, mine)).toThrow(NotFoundError);
  });
});

describe("item.created describer", () => {
  it("lists the tags a save created", () => {
    const ctx = setUp();
    const save = ctx.op(() => ctx.items.create(agent, { url: "https://a.com", tags: ["fresh"] }));

    expect(ctx.history.getOperation(user, save).changes).toEqual([
      expect.objectContaining({ kind: "created" }),
      expect.objectContaining({ kind: "tags", created: ["fresh"] }),
    ]);
  });
});

describe("describers", () => {
  it("has a describer for every activity action", () => {
    expect(Object.keys(describers).sort()).toEqual([...activityActions].sort());
  });
});

describe("historyService.undoSession", () => {
  it("undoes the session newest first and reports what it skipped", () => {
    const ctx = setUp();
    ctx.save("https://a.com");
    ctx.advance(minute);
    ctx.save("https://b.com");
    ctx.advance(minute);
    ctx.items.update(user, ctx.itemId("https://a.com/"), { tags: ["mine"] });
    const page = ctx.history.listOperations(user, "k1");
    const sessionId = page.operations[0]?.session.id ?? "";

    const result = ctx.history.undoSession(user, "k1", sessionId);

    expect(result.undone).toEqual([page.operations[0]?.id]);
    expect(result.skipped).toEqual([
      expect.objectContaining({ id: page.operations[1]?.id, code: "undo_conflict" }),
    ]);
    expect(ctx.store.trash.allItemIds()).toEqual([ctx.itemId("https://b.com/")]);
  });

  it("refuses an unknown session and API keys", () => {
    const ctx = setUp();
    expect(() => ctx.history.undoSession(user, "k1", "nope")).toThrow(NotFoundError);
    expect(() => ctx.history.undoSession(keyActor("reorganize"), "k1", "nope")).toThrow(
      ForbiddenError,
    );
  });
});
