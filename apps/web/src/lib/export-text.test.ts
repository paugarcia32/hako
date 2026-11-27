import type { ExportSummary } from "@hako/schemas";
import { HakoApiError } from "@hako/sdk";
import { describe, expect, it } from "vitest";
import { errorMessage } from "./error-message.js";
import {
  exportDetails,
  exportErrorText,
  exportExpiryText,
  exportProgress,
  exportScopeLabel,
  exportStatusLine,
} from "./export-text.js";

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

describe("exportScopeLabel", () => {
  it("names each scope", () => {
    expect(exportScopeLabel({ kind: "library" })).toBe("Whole library");
    expect(exportScopeLabel({ kind: "project", projectId: "p" }, "Reading")).toBe("Reading");
    expect(exportScopeLabel({ kind: "project", projectId: "p" })).toBe("One project");
    expect(exportScopeLabel({ kind: "query", query: "tag:ai" })).toBe("View: tag:ai");
  });
});

describe("exportDetails", () => {
  it("lists format, scope, size and items", () => {
    const entry = summary({ format: "hako", bytes: 1536, itemCount: 1 });
    expect(exportDetails(entry)).toEqual(["Hako archive", "Whole library", "1.5 KB", "1 item"]);
  });

  it("leaves out what is not known yet", () => {
    expect(exportDetails(summary({ format: "csv" }))).toEqual(["CSV", "Whole library"]);
  });
});

describe("exportStatusLine", () => {
  it("describes each status", () => {
    expect(exportStatusLine(summary({ status: "queued" }))).toBe("Waiting to start");
    expect(exportStatusLine(summary({ status: "running" }))).toBe("Exporting…");
    expect(exportStatusLine(summary({ status: "running", progress: { done: 3, total: 10 } }))).toBe(
      "Exporting · 3 / 10",
    );
    expect(exportStatusLine(summary({ status: "cancelled" }))).toBe("Cancelled");
    expect(exportStatusLine(summary({ status: "failed" }))).toBe("The export failed");
  });
});

describe("exportProgress", () => {
  it("is a fraction once the total is known", () => {
    expect(exportProgress(summary({ progress: { done: 1, total: 4 } }))).toBe(0.25);
    expect(exportProgress(summary({}))).toBeUndefined();
  });
});

describe("exportExpiryText", () => {
  const now = new Date("2026-11-21T10:00:00.000Z");

  it("counts the days left", () => {
    expect(exportExpiryText("2026-11-28T10:00:00.000Z", now)).toBe("Expires in 7 days");
    expect(exportExpiryText("2026-11-22T09:00:00.000Z", now)).toBe("Expires in 1 day");
    expect(exportExpiryText("2026-11-21T09:00:00.000Z", now)).toBe("Expires today");
  });
});

describe("export error texts", () => {
  it("maps the export error codes", () => {
    expect(exportErrorText("export_expired")).toBe(
      "This export was deleted after 7 days. Export again.",
    );
    expect(exportErrorText("nope")).toBeUndefined();
  });

  it("shows them through errorMessage", () => {
    const err = new HakoApiError(410, "export_expired", "raw");
    expect(errorMessage(err)).toBe("This export was deleted after 7 days. Export again.");
  });
});
