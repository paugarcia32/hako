import type { ImportDetail, ImportPreviewCounts, ImportSummary } from "@hako/schemas";
import { HakoApiError } from "@hako/sdk";
import { describe, expect, it } from "vitest";
import { errorMessage } from "./error-message.js";
import {
  droppedText,
  entryReasonText,
  fetchProgressText,
  importFormatLabel,
  importItemCount,
  importStatusLine,
  importTitle,
  previewCountLines,
} from "./import-text.js";

const counts: ImportPreviewCounts = {
  total: 375,
  new: 320,
  existing: 45,
  trashed: 3,
  invalid: 7,
  duplicateInFile: 0,
};

function summary(overrides: Partial<ImportSummary>): ImportSummary {
  return {
    id: "i1",
    filename: "bookmarks.html",
    format: "netscape",
    status: "ready",
    createdAt: "2026-11-21T10:00:00.000Z",
    ...overrides,
  };
}

describe("previewCountLines", () => {
  it("lists only the counts that are not zero", () => {
    expect(previewCountLines(counts)).toEqual([
      "320 new",
      "45 already in Hako",
      "3 in the trash (will be restored)",
      "7 invalid",
    ]);
  });

  it("names the entries repeated in the file", () => {
    const repeated = { ...counts, new: 0, existing: 0, trashed: 0, invalid: 0, duplicateInFile: 2 };
    expect(previewCountLines(repeated)).toEqual(["2 repeated in the file"]);
  });
});

describe("droppedText", () => {
  it("shows the dropped fields that are not zero", () => {
    const dropped: ImportDetail["dropped"] = { favorites: 34, highlights: 120, private: 1 };
    expect(droppedText(dropped)).toBe(
      "34 favorites · 120 highlights · 1 private flag — Hako has no place for them yet",
    );
    expect(droppedText({ favorites: 0, highlights: 2, private: 0 })).toBe(
      "2 highlights — Hako has no place for them yet",
    );
  });

  it("says nothing when no field is dropped", () => {
    expect(droppedText({ favorites: 0, highlights: 0, private: 0 })).toBeUndefined();
  });
});

describe("importItemCount", () => {
  it("counts new and restored items, and the existing ones only when merging", () => {
    expect(importItemCount(counts, "skip")).toBe(323);
    expect(importItemCount(counts, "merge")).toBe(368);
  });
});

describe("importFormatLabel", () => {
  it.each([
    [{ format: "netscape" }, "Netscape HTML"],
    [{ format: "csv", csvProfile: "pocket" }, "Pocket"],
    [{ format: "csv", csvProfile: "readwise" }, "Readwise Reader"],
    [{ format: "csv", csvProfile: "generic" }, "CSV"],
    [{ format: "csv" }, "CSV"],
    [{ format: "pinboard" }, "Pinboard JSON"],
    [{ format: "urls" }, "URL list"],
  ] as const)("labels %j as %s", (input, label) => {
    expect(importFormatLabel(input)).toBe(label);
  });
});

describe("importTitle", () => {
  it.each([
    [{ format: "netscape" }, "Browser bookmarks"],
    [{ format: "csv", csvProfile: "pocket" }, "Pocket"],
    [{ format: "csv", csvProfile: "raindrop" }, "Raindrop.io"],
    [{ format: "csv" }, "CSV file"],
    [{ format: "pinboard" }, "Pinboard"],
    [{ format: "urls" }, "List of URLs"],
  ] as const)("names %j as %s", (input, title) => {
    expect(importTitle(input)).toBe(title);
  });
});

describe("importStatusLine", () => {
  it("shows the progress of a running import and the reason of a failed one", () => {
    const running = summary({ status: "running", progress: { done: 1200, total: 4500 } });
    expect(importStatusLine(running)).toBe("Importing · 1200 / 4500");
    expect(importStatusLine(summary({ status: "failed", errorCode: "import_empty" }))).toBe(
      "The file has no bookmarks in it.",
    );
  });
});

describe("fetchProgressText", () => {
  it("adds the failures only when there are some", () => {
    expect(fetchProgressText({ total: 450, active: 300, done: 120, failed: 0 })).toBe(
      "Fetching pages · 120 / 450",
    );
    expect(fetchProgressText({ total: 450, active: 300, done: 120, failed: 12 })).toBe(
      "Fetching pages · 120 / 450 · 12 failed",
    );
  });
});

describe("entryReasonText", () => {
  it("explains the codes of entries left out", () => {
    expect(entryReasonText("url_invalid")).toBe("Not a valid web address");
    expect(entryReasonText("duplicate_in_file")).toBe("Repeated in the file");
    expect(entryReasonText("exists")).toBe("Already in Hako");
    expect(entryReasonText("fetch_dns")).toBe("DNS lookup failed");
  });
});

describe("errorMessage for import codes", () => {
  it.each([
    [
      "import_unrecognized",
      "This file isn't a bookmarks export Hako can read. Try the HTML or CSV export of your browser or app.",
    ],
    ["import_empty", "The file has no bookmarks in it."],
    [
      "import_too_many_entries",
      "The file has more than 50,000 bookmarks. Split it and import the parts.",
    ],
    ["import_not_ready", "The file is still being read. Try again in a moment."],
  ])("maps %s", (code, text) => {
    expect(errorMessage(new HakoApiError(422, code, "raw"))).toBe(text);
  });

  it("shows the size limit of a file that is too large", () => {
    const err = new HakoApiError(413, "file_too_large", "raw", { maxBytes: 50 * 1024 * 1024 });
    expect(errorMessage(err)).toBe("The file is larger than 50 MB, the limit");
  });
});
