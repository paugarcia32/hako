import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parsePinboard } from "./parse-pinboard.js";

const fixture = readFileSync(new URL("./__fixtures__/pinboard.json", import.meta.url), "utf8");

describe("parsePinboard", () => {
  it("reads title, note, tags, date and the to-read flag, and skips bookmarklets", () => {
    expect(parsePinboard(fixture)).toEqual([
      {
        url: "https://example.com/read-later",
        title: "Read later",
        note: "Worth a slow read",
        tags: ["web", "css", "design"],
        folders: [],
        addedAt: new Date("2023-11-14T22:13:20Z"),
        status: "inbox",
        dropped: {},
      },
      { url: "https://example.com/plain", tags: [], folders: [], dropped: {} },
    ]);
  });

  it("leaves the status unset when the bookmark is not marked to read", () => {
    const [entry] = parsePinboard('[{"href":"https://a.com","toread":"no"}]');
    expect(entry?.status).toBeUndefined();
  });

  it("refuses text that is not JSON or not a list of bookmarks", () => {
    for (const text of ["nope", '{"href":"https://a.com"}', '[{"title":"x"}]']) {
      expect(() => parsePinboard(text)).toThrow(
        expect.objectContaining({ code: "import_unrecognized" }),
      );
    }
  });
});
