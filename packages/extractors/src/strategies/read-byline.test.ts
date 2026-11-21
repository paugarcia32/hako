import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readPageByline } from "./read-byline.js";

const page = (head: string, body = "") => ({
  url: "https://blog.example/post",
  html: `<!doctype html><html><head>${head}</head><body>${body}</body></html>`,
});
const ld = (json: unknown) => `<script type="application/ld+json">${JSON.stringify(json)}</script>`;

describe("readPageByline", () => {
  it("reads a JSON-LD author object and datePublished", () => {
    const served = page(
      ld({
        "@type": "Article",
        author: { "@type": "Person", name: "Ada Lovelace" },
        datePublished: "2024-05-01T08:00:00+02:00",
      }),
    );

    expect(readPageByline(served)).toEqual({
      author: "Ada Lovelace",
      publishedAt: "2024-05-01T06:00:00.000Z",
    });
  });

  it("reads a JSON-LD author string and an author array inside @graph", () => {
    expect(readPageByline(page(ld({ "@type": "Article", author: "Grace Hopper" })))).toEqual({
      author: "Grace Hopper",
    });
    const graph = page(
      ld({
        "@graph": [
          { "@type": "WebSite" },
          { "@type": "BlogPosting", author: [{ name: "A" }, "B"], datePublished: "2023-01-02" },
        ],
      }),
    );

    expect(readPageByline(graph)).toEqual({
      author: "A, B",
      publishedAt: "2023-01-02T00:00:00.000Z",
    });
  });

  it("reads uploadDate from a JSON-LD VideoObject", () => {
    const served = page(ld({ "@type": "VideoObject", uploadDate: "2022-11-30T12:00:00Z" }));

    expect(readPageByline(served)).toEqual({ publishedAt: "2022-11-30T12:00:00.000Z" });
  });

  it("falls back to meta tags", () => {
    const served = page(
      `<meta name="author" content=" Linus "><meta property="article:published_time" content="2021-07-04T10:00:00Z">`,
    );

    expect(readPageByline(served)).toEqual({
      author: "Linus",
      publishedAt: "2021-07-04T10:00:00.000Z",
    });
  });

  it("drops dates it cannot parse", () => {
    const served = page(
      `<meta name="author" content="Linus"><meta property="article:published_time" content="last tuesday">`,
    );

    expect(readPageByline(served)).toEqual({ author: "Linus" });
  });

  it("skips broken JSON-LD and returns nothing for a page with no byline", () => {
    expect(readPageByline(page(`<script type="application/ld+json">{ broken</script>`))).toEqual(
      {},
    );
  });

  it("reads the YouTube channel and upload date from the watch page", () => {
    const html = readFileSync(
      new URL("./__fixtures__/youtube-captions-watch.html", import.meta.url),
      "utf8",
    );

    expect(readPageByline({ url: "https://www.youtube.com/watch?v=abcDEF12345", html })).toEqual({
      author: "Keeb Maker",
      publishedAt: "2024-03-09T18:15:00.000Z",
    });
  });

  it("falls back to the player response author", () => {
    const served = page(
      "",
      `<script>var ytInitialPlayerResponse = {"videoDetails":{"author":"Player Channel"}};</script>`,
    );

    expect(readPageByline(served)).toEqual({ author: "Player Channel" });
  });
});
