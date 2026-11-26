import type { ImportDetail, ImportPreviewCounts } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import {
  duplicatesDescription,
  fetchDescription,
  folderModeDescription,
  importFileLine,
  importStartLabel,
  importSummaryText,
  statusDescription,
} from "./import-step-text.js";

const counts: ImportPreviewCounts = {
  total: 1241,
  new: 1200,
  existing: 37,
  trashed: 4,
  invalid: 0,
  duplicateInFile: 0,
};

const detail: Pick<ImportDetail, "format" | "csvProfile" | "counts" | "folders"> = {
  format: "netscape",
  counts,
  folders: [
    { name: "Rust", count: 3, children: [{ name: "Async", count: 1, children: [] }] },
    { name: "Homelab", count: 2, children: [] },
  ],
};

describe("importFileLine", () => {
  it("joins the size, the format, the links with their folders and the existing ones", () => {
    expect(importFileLine(detail, 412 * 1024)).toBe(
      "412 KB · Netscape HTML · 1,241 links in 3 folders · 37 already in Hako",
    );
  });

  it("leaves out what the data doesn't have", () => {
    const line = importFileLine(
      { format: "urls", counts: { ...counts, existing: 0, total: 1 }, folders: [] },
      undefined,
    );
    expect(line).toBe("URL list · 1 link");
  });
});

describe("folderModeDescription", () => {
  it("explains each way of placing folders", () => {
    expect(folderModeDescription("projects", false)).toMatch(/projects/);
    expect(folderModeDescription("projects", true)).toMatch(/one project/);
    expect(folderModeDescription("tags", false)).toMatch(/tag/);
    expect(folderModeDescription("ignore", false)).toMatch(/left out/);
  });
});

describe("statusDescription", () => {
  it("names the number of bookmarks an archive keeps out of the Inbox", () => {
    expect(statusDescription("archived", 1204)).toBe(
      "Archive keeps 1,204 old bookmarks out of your Inbox. They are still in All and in search.",
    );
    expect(statusDescription("inbox", 3)).toMatch(/Inbox/);
    expect(statusDescription("read", 3)).toMatch(/read/);
  });
});

describe("duplicatesDescription", () => {
  it("says what skipping and merging do to the saved links", () => {
    expect(duplicatesDescription(37, "skip")).toBe(
      "37 links are already saved. Skipping keeps your notes and tags on them as they are.",
    );
    expect(duplicatesDescription(1, "merge")).toMatch(/^1 link is already saved\. Merging/);
  });
});

describe("fetchDescription", () => {
  it("tells apart fetching and not fetching", () => {
    expect(fetchDescription(true)).toMatch(/background/);
    expect(fetchDescription(false)).toMatch(/title from the file/);
  });
});

describe("importSummaryText", () => {
  it("counts the new and restored items and the skipped or merged ones", () => {
    expect(importSummaryText(counts, "skip")).toBe("1,204 new items · 37 skipped");
    expect(importSummaryText(counts, "merge")).toBe("1,204 new items · 37 merged");
  });

  it("adds the invalid entries only when there are some", () => {
    expect(importSummaryText({ ...counts, existing: 0, invalid: 2 }, "skip")).toBe(
      "1,204 new items · 2 invalid",
    );
  });
});

describe("importStartLabel", () => {
  it("labels the button with the count", () => {
    expect(importStartLabel(1204)).toBe("Import 1,204 bookmarks");
    expect(importStartLabel(1)).toBe("Import 1 bookmark");
  });
});
