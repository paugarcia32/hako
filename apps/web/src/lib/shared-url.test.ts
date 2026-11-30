import { describe, expect, it } from "vitest";
import { sharedUrl } from "./shared-url.js";

describe("sharedUrl", () => {
  it("takes the url field", () => {
    expect(sharedUrl({ url: " https://example.com/a?b=1 " })).toBe("https://example.com/a?b=1");
  });

  it("finds the link inside the text when url is empty", () => {
    expect(sharedUrl({ url: "", text: "Look at this https://youtu.be/abc123 via the app" })).toBe(
      "https://youtu.be/abc123",
    );
  });

  it("falls back to the title", () => {
    expect(sharedUrl({ title: "Article http://example.com/post", text: "no link here" })).toBe(
      "http://example.com/post",
    );
  });

  it("prefers url over text and text over title", () => {
    expect(
      sharedUrl({
        url: "https://a.com",
        text: "https://b.com",
        title: "https://c.com",
      }),
    ).toBe("https://a.com");
    expect(sharedUrl({ text: "https://b.com", title: "https://c.com" })).toBe("https://b.com");
  });

  it("takes the first of several links", () => {
    expect(sharedUrl({ text: "https://first.com and https://second.com" })).toBe(
      "https://first.com",
    );
  });

  it.each([
    ["Read https://example.com/post.", "https://example.com/post"],
    ["(https://example.com/post)", "https://example.com/post"],
    ["see https://example.com/a, then", "https://example.com/a"],
    ["“https://example.com/a”", "https://example.com/a"],
    [
      "https://en.wikipedia.org/wiki/Box_(container)",
      "https://en.wikipedia.org/wiki/Box_(container)",
    ],
    [
      "(https://en.wikipedia.org/wiki/Box_(container))",
      "https://en.wikipedia.org/wiki/Box_(container)",
    ],
    ["[https://example.com/a]", "https://example.com/a"],
  ])("trims what isn't part of the link in %j", (text, expected) => {
    expect(sharedUrl({ text })).toBe(expected);
  });

  it.each([
    {},
    { url: "", text: "", title: "" },
    { text: "just some words" },
    { text: "example.com/no-scheme" },
    { url: "javascript:alert(1)" },
    { text: "mailto:me@example.com" },
    { url: "ftp://example.com/file" },
    { text: "https://" },
  ])("finds no link in %j", (shared) => {
    expect(sharedUrl(shared)).toBeUndefined();
  });
});
