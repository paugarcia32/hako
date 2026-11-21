import { describe, expect, it } from "vitest";
import {
  activityLabel,
  jobErrorText,
  jobStepText,
  jobTypeLabel,
  limitedText,
  strategyLabel,
} from "./job-messages.js";

const summary = { running: 0, queued: 0, retrying: 0, failed: 0, workers: 2, batches: [] };

describe("jobErrorText", () => {
  it("falls back to a generic message for codes it does not know", () => {
    expect(jobErrorText({ code: "something_new", details: {} }).line).toBe("Something went wrong");
  });

  it("explains a PDF with too many pages", () => {
    expect(
      jobErrorText({ code: "pdf_too_many_pages", details: { pages: 900, maxPages: 500 } }),
    ).toEqual({
      line: "The PDF has 900 pages",
      explanation: "The PDF has more pages than Hako reads (up to 500), so it keeps the file only.",
    });
  });

  it("knows the file error codes", () => {
    for (const code of ["file_exists", "file_unreadable", "file_unsupported", "pdf_timeout"]) {
      expect(jobErrorText({ code, details: {} }).line).not.toBe("Something went wrong");
    }
  });

  it("explains a 403 with the status and the host", () => {
    expect(
      jobErrorText({ code: "fetch_http_4xx", details: { httpStatus: 403, host: "medium.com" } }),
    ).toEqual({
      line: "403 Forbidden · the site blocked the fetch",
      explanation:
        "medium.com answered 403 Forbidden. The site blocks automated readers, so Hako has the link but not the text.",
      response: "403 Forbidden",
    });
  });

  it.each([
    [
      { code: "fetch_dns", details: { host: "wiki.home.lan" } },
      "DNS lookup failed for wiki.home.lan",
    ],
    [{ code: "fetch_timeout", details: { timeoutMs: 30_000 } }, "Timed out after 30 s"],
    [{ code: "fetch_http_4xx", details: { httpStatus: 404 } }, "404 Not Found · the page is gone"],
    [{ code: "fetch_http_4xx" }, "The site refused the page"],
    [{ code: "unknown" }, "Something went wrong"],
    [{ code: "something_new" }, "Something went wrong"],
  ])("gives %o the line %s", (error, line) => {
    expect(jobErrorText(error).line).toBe(line);
  });
});

describe("jobStepText", () => {
  it("names known steps and falls back for others", () => {
    expect(jobStepText("extracting_text")).toBe("Extracting text");
    expect(jobStepText("transcoding")).toBe("Working");
  });
});

describe("activityLabel", () => {
  it("names the work of a single type and counts jobs across several", () => {
    expect(activityLabel({ ...summary, byType: { fetch_item: { active: 4, failed: 0 } } })).toBe(
      "Fetching 4 items…",
    );
    expect(
      activityLabel({
        ...summary,
        byType: { fetch_item: { active: 4, failed: 0 }, import: { active: 2, failed: 0 } },
      }),
    ).toBe("Working on 6 jobs…");
    expect(activityLabel({ ...summary, byType: { fetch_item: { active: 0, failed: 2 } } })).toBe(
      undefined,
    );
  });
});

describe("limitedText", () => {
  it("explains each reason with the site's host", () => {
    expect(
      limitedText("challenge_page", "https://www.reddit.com/r/keebs/comments/1/corne/"),
    ).toEqual({
      line: "The site asked for a browser check",
      explanation:
        "reddit.com asked for a browser check, so Hako has the link but not the content.",
    });
    expect(limitedText("login_wall", "https://instagram.com/p/1").line).toBe(
      "The site asks to log in first",
    );
    expect(limitedText(undefined, "https://a.example/x").line).toBe(
      "The site only showed a generic page",
    );
  });
});

describe("strategyLabel", () => {
  it("names known strategies and falls back for others", () => {
    expect(strategyLabel("reddit")).toBe("Reddit's embed");
    expect(strategyLabel("archive")).toBe("the Wayback Machine");
    expect(strategyLabel("new_site")).toBe("new site");
  });
});

describe("import jobs", () => {
  it("names the import job types and steps", () => {
    expect(jobTypeLabel("read_import")).toBe("Reading bookmarks file");
    expect(jobTypeLabel("run_import")).toBe("Importing bookmarks");
    expect(jobStepText("import.read")).toBe("Reading file");
    expect(jobStepText("import.items")).toBe("Adding items");
  });
});

describe("export jobs", () => {
  it("names the export job type and steps", () => {
    expect(jobTypeLabel("run_export")).toBe("Exporting library");
    expect(jobStepText("export.items")).toBe("Writing items");
    expect(jobStepText("export.files")).toBe("Copying files");
  });
});
