import type { ActivityRecord } from "@hako/db";
import { describe, expect, it } from "vitest";
import { operationKindOf } from "./operation-kind.js";

function row(action: string, data: ActivityRecord["data"] = {}): ActivityRecord {
  return {
    id: "a",
    actor: "apiKey:k1",
    action,
    targetKind: "item",
    targetId: "i1",
    data,
    operationId: "o1",
    createdAt: new Date(0),
  };
}

describe("operationKindOf", () => {
  it.each([
    [row("item.created"), "save"],
    [row("feed_entry.saved"), "save"],
    [row("item.note_added"), "note"],
    [row("tag.accepted"), "tag"],
    [row("tag.merged"), "merge"],
    [row("item.updated", { status: { from: "inbox", to: "archived" } }), "archive"],
    [row("item.updated", { projectId: { to: "p1" } }), "move"],
    [row("item.updated", { tags: { added: ["t"], removed: [] } }), "tag"],
    [row("item.updated", { title: { from: "a", to: "b" } }), "other"],
    [row("settings.updated"), "other"],
  ])("maps %j to %s", (activity, kind) => {
    expect(operationKindOf([activity])).toBe(kind);
  });

  it("takes the first row that says something", () => {
    expect(operationKindOf([row("settings.updated"), row("item.note_set")])).toBe("note");
    expect(operationKindOf([])).toBe("other");
  });
});
