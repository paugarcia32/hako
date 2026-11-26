import type { ProjectSummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { projectsSummary, trashNote } from "./project-labels.js";

function project(inbox: number, read: number, archived: number): ProjectSummary {
  return { counts: { inbox, read, archived } } as ProjectSummary;
}

describe("projectsSummary", () => {
  it("counts projects and the items in all statuses", () => {
    expect(projectsSummary([project(6, 12, 5), project(4, 15, 22)])).toBe("2 projects · 64 items");
  });

  it("uses singular forms", () => {
    expect(projectsSummary([project(1, 0, 0)])).toBe("1 project · 1 item");
  });

  it("handles no projects", () => {
    expect(projectsSummary([])).toBe("0 projects · 0 items");
  });
});

describe("trashNote", () => {
  it("names the configured days", () => {
    expect(trashNote(30)).toBe("Deleted projects stay in the Trash for 30 days.");
  });

  it("covers never emptying and an unloaded setting", () => {
    expect(trashNote(null)).toBe("Deleted projects stay in the Trash until you empty it.");
    expect(trashNote(undefined)).toBe("Deleted projects stay in the Trash.");
  });
});
