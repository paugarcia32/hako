import type { AgentOperation } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { groupOperationsBySession } from "./group-operations.js";

function operation(id: string, sessionId: string, position: number): AgentOperation {
  return {
    id,
    label: `Action ${id}`,
    createdAt: "2026-11-19T12:00:00.000Z",
    session: {
      id: sessionId,
      startedAt: "2026-11-19T11:00:00.000Z",
      endedAt: "2026-11-19T12:00:00.000Z",
      size: 3,
      position,
    },
    targets: [],
    targetCount: 0,
  };
}

describe("groupOperationsBySession", () => {
  it("keeps the order and gathers operations of the same session", () => {
    const groups = groupOperationsBySession([
      operation("c", "s2", 2),
      operation("b", "s2", 1),
      operation("a", "s1", 1),
    ]);
    expect(groups.map((group) => group.session.id)).toEqual(["s2", "s1"]);
    expect(groups[0]?.operations.map((o) => o.id)).toEqual(["c", "b"]);
  });

  it("joins a session split across pages", () => {
    const groups = groupOperationsBySession([
      operation("d", "s2", 3),
      operation("c", "s1", 2),
      operation("b", "s1", 1),
    ]);
    expect(groups).toHaveLength(2);
  });

  it("returns nothing for no operations", () => {
    expect(groupOperationsBySession([])).toEqual([]);
  });
});
