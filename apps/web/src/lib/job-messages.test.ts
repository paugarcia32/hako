import { describe, expect, it } from "vitest";
import { activityLabel, jobErrorText, jobStepText } from "./job-messages.js";

const summary = { running: 0, queued: 0, retrying: 0, failed: 0, workers: 2 };

describe("jobErrorText", () => {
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
