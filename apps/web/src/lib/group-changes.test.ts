import type { OperationChange, TargetRef } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { groupChangesByTarget } from "./group-changes.js";

const item = (id: string): TargetRef => ({ type: "item", id, name: id, state: "live" });

describe("groupChangesByTarget", () => {
  it("puts every change to one target under it, in the order they came", () => {
    const changes: OperationChange[] = [
      { kind: "fields", target: item("a"), fields: [{ field: "title", to: "A" }] },
      { kind: "created", target: item("b") },
      { kind: "tags", target: item("a"), added: ["x"], removed: [], created: [] },
      { kind: "reordered", targetKind: "project", count: 3 },
    ];

    const groups = groupChangesByTarget(changes);

    expect(groups.map((g) => [g.target?.id, g.changes.map((c) => c.kind)])).toEqual([
      ["a", ["fields", "tags"]],
      ["b", ["created"]],
      [undefined, ["reordered"]],
    ]);
  });
});
