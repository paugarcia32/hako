import type { AgentSummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { actionsLabel, agentActivityLabel, sessionRange, targetsSummary } from "./agent-labels.js";

const now = new Date("2026-11-19T12:00:00.000Z");
const agent: AgentSummary = { id: "k1", name: "bot", deleted: false, recentActions: 14 };

describe("agent labels", () => {
  it("counts actions", () => {
    expect(actionsLabel(1)).toBe("1 action");
    expect(actionsLabel(4)).toBe("4 actions");
  });

  it("says when the agent was last active and how much it did", () => {
    expect(agentActivityLabel({ ...agent, lastActivityAt: "2026-11-19T10:00:00.000Z" }, now)).toBe(
      "Active 2 h ago · 14 actions today",
    );
    expect(agentActivityLabel({ ...agent, recentActions: 0 }, now)).toBe("No activity");
  });

  it("shows one time for a session within a single minute", () => {
    const start = "2026-11-19T10:31:05.000Z";
    expect(sessionRange(start, "2026-11-19T10:31:40.000Z", now)).toBe(
      sessionRange(start, start, now),
    );
    expect(sessionRange(start, "2026-11-19T10:45:00.000Z", now)).toContain("–");
  });

  it("names the first target and counts the rest", () => {
    const target = { type: "item", id: "i1", name: "A read", state: "live" } as const;
    expect(targetsSummary([target], 3)).toEqual({ target: "A read", extra: 2 });
    expect(targetsSummary([], 0)).toEqual({ target: undefined, extra: 0 });
  });
});
