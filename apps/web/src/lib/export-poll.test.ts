import type { ExportSummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { exportPollInterval, exportsPollInterval } from "./export-poll.js";

function summary(overrides: Partial<ExportSummary>): ExportSummary {
  return {
    id: "e1",
    format: "html",
    scope: { kind: "library" },
    status: "done",
    filename: "hako-export.html",
    createdAt: "2026-11-21T10:00:00.000Z",
    ...overrides,
  };
}

describe("exportPollInterval", () => {
  it("polls every second while queued or running", () => {
    expect(exportPollInterval(summary({ status: "queued" }))).toBe(1000);
    expect(exportPollInterval(summary({ status: "running" }))).toBe(1000);
  });

  it("stops once finished or when there is nothing yet", () => {
    for (const status of ["done", "failed", "cancelled", "expired"] as const) {
      expect(exportPollInterval(summary({ status }))).toBe(false);
    }
    expect(exportPollInterval(undefined)).toBe(false);
  });
});

describe("exportsPollInterval", () => {
  it("polls the list while any export is busy", () => {
    expect(exportsPollInterval([summary({}), summary({ status: "running" })])).toBe(1000);
    expect(exportsPollInterval([summary({})])).toBe(false);
    expect(exportsPollInterval(undefined)).toBe(false);
  });
});
