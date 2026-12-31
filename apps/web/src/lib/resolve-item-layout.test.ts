import type { AppSettings } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { resolveItemLayout } from "./resolve-item-layout.js";

const prefersBoard: AppSettings = {
  trashRetentionDays: 30,
  feedRefreshMinutes: 60,
  archiveFallback: false,
  agentSessionGapMinutes: 30,
  defaultLayout: "board",
};

describe("resolveItemLayout", () => {
  it("uses the preference when the URL has no layout", () => {
    expect(resolveItemLayout(undefined, { data: prefersBoard, isPending: false })).toBe("board");
  });

  it("puts the URL's layout before the preference", () => {
    expect(resolveItemLayout("list", { data: prefersBoard, isPending: false })).toBe("list");
    expect(resolveItemLayout("list", { data: undefined, isPending: true })).toBe("list");
  });

  it("waits for the preference, and falls back to the list when it can't be read", () => {
    expect(resolveItemLayout(undefined, { data: undefined, isPending: true })).toBeUndefined();
    expect(resolveItemLayout(undefined, { data: undefined, isPending: false })).toBe("list");
  });
});
