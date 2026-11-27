import type { AgentSummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import {
  actionsLabel,
  agentActivityLabel,
  changesLabel,
  clockTime,
  labelParts,
  sessionMeta,
  sessionTimes,
  targetsSummary,
  undoneLabel,
} from "./agent-labels.js";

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

  it("counts changes", () => {
    expect(changesLabel(1)).toBe("1 change");
    expect(changesLabel(3)).toBe("3 changes");
  });

  it("shows one time for a session within a single minute", () => {
    const start = "2026-11-19T10:31:05.000Z";
    expect(sessionTimes(start, "2026-11-19T10:31:40.000Z", now)).toBe(clockTime(start));
    expect(sessionTimes(start, "2026-11-19T10:45:00.000Z", now)).toContain("–");
  });

  it("puts the end's day on a session that crosses midnight", () => {
    const text = sessionTimes(
      new Date(2026, 10, 18, 23, 30).toISOString(),
      new Date(2026, 10, 19, 1, 30).toISOString(),
      now,
    );
    expect(text.split("–")).toHaveLength(2);
    expect(text).toMatch(/Today|Yesterday|Nov/);
  });

  it("describes a session with its key, access level and size", () => {
    const session = {
      startedAt: "2026-11-19T10:31:05.000Z",
      endedAt: "2026-11-19T10:31:20.000Z",
      size: 3,
    };
    expect(sessionMeta(session, "bot", "Add", now)).toBe(
      `${clockTime(session.startedAt)} · key bot · Add · 3 changes`,
    );
    expect(sessionMeta(session, "bot", undefined, now)).toBe(
      `${clockTime(session.startedAt)} · key bot · 3 changes`,
    );
  });

  it("says who undid an action and when", () => {
    const today = new Date(2026, 10, 19, 12, 0);
    const iso = new Date(2026, 10, 19, 8, 12).toISOString();
    expect(undoneLabel(iso, today)).toBe(`Undone by you · ${clockTime(iso)}`);
    expect(undoneLabel(new Date(2026, 10, 18, 8, 12).toISOString(), today)).toContain("Yesterday");
  });

  it("names the first target and counts the rest", () => {
    const target = { kind: "item", id: "i1", name: "A read", state: "live" } as const;
    expect(targetsSummary([target], 3)).toEqual({ target: "A read", extra: 2 });
    expect(targetsSummary([], 0)).toEqual({ target: undefined, extra: 0 });
  });

  it("splits the quoted names out of a label", () => {
    expect(labelParts("Added a note to “Local-first” and “CRDTs”")).toEqual([
      { text: "Added a note to ", quoted: false },
      { text: "Local-first", quoted: true },
      { text: " and ", quoted: false },
      { text: "CRDTs", quoted: true },
    ]);
    expect(labelParts("Moved 12 items to infra")).toEqual([
      { text: "Moved 12 items to infra", quoted: false },
    ]);
  });
});
