import { describe, expect, it } from "vitest";
import { youtubeIdOf } from "./youtube-id-of.js";

const id = "dQw4w9WgXcQ";

describe("youtubeIdOf", () => {
  it.each([
    ["a watch URL", `https://www.youtube.com/watch?v=${id}&t=30s`],
    ["a mobile watch URL", `https://m.youtube.com/watch?v=${id}`],
    ["a shorts URL", `https://www.youtube.com/shorts/${id}`],
    ["a short link", `https://youtu.be/${id}?si=abc`],
    ["an embed URL", `https://www.youtube-nocookie.com/embed/${id}`],
    ["a live URL", `https://youtube.com/live/${id}`],
  ])("finds the id in %s", (_, url) => {
    expect(youtubeIdOf(url)).toBe(id);
  });

  it.each([
    ["another site", "https://vimeo.com/123456789"],
    ["a channel page", "https://www.youtube.com/@somebody"],
    ["a watch URL without an id", "https://www.youtube.com/watch"],
    ["an id of the wrong length", "https://youtu.be/short"],
    ["text that is not a URL", "not a url"],
    ["a lookalike host", `https://youtube.com.example.org/watch?v=${id}`],
  ])("returns undefined for %s", (_, url) => {
    expect(youtubeIdOf(url)).toBeUndefined();
  });

  it("returns undefined when there is no URL", () => {
    expect(youtubeIdOf(undefined)).toBeUndefined();
  });
});
