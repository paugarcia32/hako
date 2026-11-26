import type { AgentFeedOperation } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { groupAgentFeed } from "./group-agent-feed.js";

const now = new Date(2026, 10, 19, 12, 0);

function operation(id: string, sessionId: string, at: Date, agentId = "k1"): AgentFeedOperation {
  return {
    id,
    label: `Action ${id}`,
    kind: "other",
    createdAt: at.toISOString(),
    session: {
      id: sessionId,
      startedAt: at.toISOString(),
      endedAt: at.toISOString(),
      size: 1,
      position: 1,
    },
    targets: [],
    targetCount: 0,
    agent: { id: agentId, name: agentId, deleted: false },
  };
}

describe("groupAgentFeed", () => {
  it("gathers a session's operations and puts sessions under the day of their newest action", () => {
    const days = groupAgentFeed(
      [
        operation("d", "s2", new Date(2026, 10, 19, 11, 0), "k2"),
        operation("c", "s1", new Date(2026, 10, 19, 10, 0)),
        operation("b", "s1", new Date(2026, 10, 18, 23, 59)),
        operation("a", "s0", new Date(2026, 10, 10, 9, 0)),
      ],
      now,
    );

    expect(days.map((day) => day.label)).toEqual(["Today", expect.stringContaining("10")]);
    expect(days[0]?.sessions.map((s) => [s.session.id, s.agent.id, s.operations.length])).toEqual([
      ["s2", "k2", 1],
      ["s1", "k1", 2],
    ]);
  });

  it("names yesterday", () => {
    const days = groupAgentFeed([operation("a", "s", new Date(2026, 10, 18, 22, 0))], now);
    expect(days.map((day) => day.label)).toEqual(["Yesterday"]);
  });

  it("is empty for no operations", () => {
    expect(groupAgentFeed([], now)).toEqual([]);
  });
});
