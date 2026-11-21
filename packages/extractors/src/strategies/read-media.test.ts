import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readPageMedia } from "./read-media.js";

const fixture = (name: string, url: string) => ({
  url,
  html: readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8"),
});
const page = (head: string) => ({
  url: "https://videos.example/watch/1",
  html: `<!doctype html><html><head>${head}</head><body></body></html>`,
});

describe("readPageMedia", () => {
  it("detects a YouTube watch page and reads its itemprop duration", () => {
    const served = fixture("youtube-watch.html", "https://www.youtube.com/watch?v=abcDEF12345");

    expect(readPageMedia(served)).toEqual({ kind: "video", durationSeconds: 2292 });
  });

  it("detects a YouTube short", () => {
    const served = fixture("youtube-shorts.html", "https://www.youtube.com/shorts/xyZ98765432");

    expect(readPageMedia(served)).toEqual({ kind: "video", durationSeconds: 45 });
  });

  it("detects a Vimeo page, preferring the JSON-LD duration inside @graph", () => {
    const served = fixture("vimeo.html", "https://vimeo.com/123456");

    expect(readPageMedia(served)).toEqual({ kind: "video", durationSeconds: 754 });
  });

  it.each(["video.other", "video.movie", "video.episode", "video"])(
    "treats og:type %s as a video",
    (type) => {
      expect(readPageMedia(page(`<meta property="og:type" content="${type}">`))).toEqual({
        kind: "video",
      });
    },
  );

  it("reads a JSON-LD VideoObject listed in an array with a typed array", () => {
    const served = page(`<script type="application/ld+json">
      [{"@type":"BreadcrumbList"},{"@type":["VideoObject","Thing"],"duration":"PT1H2M3S"}]</script>`);

    expect(readPageMedia(served)).toEqual({ kind: "video", durationSeconds: 3723 });
  });

  it("reads og:video:duration and video:duration in seconds", () => {
    const og = page(
      '<meta property="og:type" content="video.other"><meta property="og:video:duration" content="90">',
    );
    const plain = page(
      '<meta property="og:type" content="video.other"><meta property="video:duration" content="61">',
    );

    expect(readPageMedia(og)).toEqual({ kind: "video", durationSeconds: 90 });
    expect(readPageMedia(plain)).toEqual({ kind: "video", durationSeconds: 61 });
  });

  it("keeps a video without a known duration", () => {
    const served = page(
      '<meta property="og:type" content="video.other"><meta itemprop="duration" content="PT0S">',
    );

    expect(readPageMedia(served)).toEqual({ kind: "video" });
  });

  it("gives nothing for an article or a page with no type", () => {
    expect(readPageMedia(fixture("article.html", "https://blog.example/a"))).toEqual({});
    expect(readPageMedia(page("<title>x</title>"))).toEqual({});
  });
});
