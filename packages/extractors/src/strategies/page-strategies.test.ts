import { describe, expect, it } from "vitest";
import type { FetchJson } from "../models/fetch-json.js";
import { findArchivedCopy } from "./find-archived-copy.js";
import { readMetadata } from "./read-metadata.js";
import { oembedUrl, readOembed } from "./read-oembed.js";

const page = (head: string, body = "") => ({
  url: "https://videos.example/watch/1",
  html: `<!doctype html><html><head>${head}</head><body>${body}</body></html>`,
});

describe("readOembed", () => {
  it("finds the oEmbed link and reads title, provider and author", async () => {
    const served = page(
      '<link rel="alternate" type="application/json+oembed" href="/oembed?url=1">',
    );
    const fetchJson: FetchJson = async () => ({
      title: "Building a split keyboard",
      author_name: "Ana",
      provider_name: "Videos",
      thumbnail_url: "https://videos.example/t.jpg",
    });

    expect(oembedUrl(served)).toBe("https://videos.example/oembed?url=1");
    expect(await readOembed(served, fetchJson)).toEqual({
      via: "oembed",
      title: "Building a split keyboard",
      siteName: "Videos",
      description: "By Ana",
      imageUrl: "https://videos.example/t.jpg",
      contentMd: "",
      wordCount: 0,
    });
  });

  it("marks the page a video when the oEmbed type is video", async () => {
    const served = page('<link rel="alternate" type="application/json+oembed" href="/oembed">');
    const video: FetchJson = async () => ({ title: "Clip", type: "video" });
    const rich: FetchJson = async () => ({ title: "Clip", type: "rich" });

    expect(await readOembed(served, video)).toMatchObject({ kind: "video" });
    expect(await readOembed(served, rich)).not.toHaveProperty("kind");
  });

  it("gives nothing when the page has no oEmbed link", async () => {
    const fetchJson: FetchJson = async () => {
      throw new Error("not called");
    };

    expect(await readOembed(page("<title>x</title>"), fetchJson)).toBeUndefined();
  });
});

describe("readMetadata", () => {
  it("reads Open Graph tags", () => {
    const served = page(`
      <meta property="og:title" content="Transparent corne">
      <meta property="og:description" content="A build log">
      <meta property="og:site_name" content="Keebs">
      <meta property="og:image" content="/cover.png">`);

    expect(readMetadata(served)).toMatchObject({
      via: "metadata",
      title: "Transparent corne",
      description: "A build log",
      siteName: "Keebs",
      imageUrl: "https://videos.example/cover.png",
    });
  });

  it("reads a JSON-LD posting with its body, skipping broken scripts", () => {
    const served = page(`
      <script type="application/ld+json">{ broken</script>
      <script type="application/ld+json">{"@graph":[{"@type":"WebSite","name":"Forum"},
        {"@type":"DiscussionForumPosting","headline":"Choc keycaps?","text":"Looking for fun designs"}]}</script>`);

    expect(readMetadata(served)).toMatchObject({
      title: "Choc keycaps?",
      contentMd: "Looking for fun designs",
      wordCount: 4,
    });
  });

  it("gives nothing for a page that says nothing about itself", () => {
    expect(readMetadata(page("<title>x</title>"))).toBeUndefined();
  });
});

describe("findArchivedCopy", () => {
  it("returns the raw snapshot over https, or nothing", async () => {
    const found: FetchJson = async () => ({
      archived_snapshots: {
        closest: {
          available: true,
          url: "http://web.archive.org/web/20261120031623/https://example.com/",
        },
      },
    });
    const none: FetchJson = async () => ({ archived_snapshots: {} });

    expect(await findArchivedCopy("https://example.com/", found)).toBe(
      "https://web.archive.org/web/20261120031623id_/https://example.com/",
    );
    expect(await findArchivedCopy("https://example.com/", none)).toBeUndefined();
  });
});
