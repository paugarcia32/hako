import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { extractArticle } from "../extract/extract-article.js";
import { fetchError } from "../fetch/fetch-error.js";
import type { FetchJson } from "../models/fetch-json.js";
import type { FetchPage } from "../models/fetch-page.js";
import type { FetchStep } from "../models/fetch-step.js";
import type { SiteAdapter } from "../models/site-adapter.js";
import { createItemFetcher } from "./create-item-fetcher.js";

const challenge = readFileSync(
  new URL("../assess/__fixtures__/reddit-challenge.html", import.meta.url),
  "utf8",
);
const article = readFileSync(
  new URL("../extract/__fixtures__/blog-post.html", import.meta.url),
  "utf8",
);
const youtube = readFileSync(
  new URL("../strategies/__fixtures__/youtube-watch.html", import.meta.url),
  "utf8",
);
const url = "https://forum.example/t/1";

const noJson: FetchJson = async (requested) => {
  throw new Error(`no JSON for ${requested}`);
};

function setUp(
  options: {
    pages?: Record<string, string | Error>;
    fetchJson?: FetchJson;
    sites?: SiteAdapter[];
  } = {},
) {
  const fetched: string[] = [];
  const steps: FetchStep[] = [];
  const fetchPage: FetchPage = async (requested) => {
    fetched.push(requested);
    const page = options.pages?.[requested];
    if (page instanceof Error) throw page;
    if (page === undefined) throw new Error(`no page for ${requested}`);
    return { url: requested, html: page };
  };
  const fetchItem = createItemFetcher({
    fetchPage,
    fetchJson: options.fetchJson ?? noJson,
    extractArticle,
    sites: options.sites ?? [],
  });
  const run = (archiveFallback = false) =>
    fetchItem(url, { archiveFallback, progress: (step) => steps.push(step) });
  return { run, fetched, steps };
}

const forumSite = (
  result: () => Promise<{ title?: string; description?: string }>,
): SiteAdapter => ({
  name: "reddit",
  matches: (candidate) => candidate.hostname === "forum.example",
  run: async () => ({ via: "reddit", contentMd: "", wordCount: 0, ...(await result()) }),
});

const blocked = fetchError("fetch_http_4xx", "Refused", { httpStatus: 403, host: "forum.example" });

describe("createItemFetcher", () => {
  it("uses a site adapter that works without fetching the page", async () => {
    const { run, fetched, steps } = setUp({
      sites: [forumSite(async () => ({ title: "Choc keycaps?", description: "by ana" }))],
    });

    const outcome = await run();

    expect(outcome).toMatchObject({ status: "ok", result: { via: "reddit" }, tried: ["reddit"] });
    expect(fetched).toEqual([]);
    expect(steps).toEqual(["trying_site"]);
  });

  it("moves on to the page when the adapter fails", async () => {
    const { run } = setUp({
      pages: { [url]: article },
      sites: [forumSite(async () => Promise.reject(new Error("403")))],
    });

    expect(await run()).toMatchObject({
      status: "ok",
      result: { via: "page" },
      tried: ["reddit", "page"],
    });
  });

  it("returns a readable page as it is, with its steps", async () => {
    const { run, steps } = setUp({ pages: { [url]: article } });

    expect(await run()).toMatchObject({ status: "ok", result: { via: "page" }, tried: ["page"] });
    expect(steps).toEqual(["fetching_page", "extracting_text"]);
  });

  it("marks a video page with its kind and duration", async () => {
    const { run } = setUp({ pages: { [url]: youtube } });

    const outcome = await run();

    expect(outcome).toMatchObject({
      status: "ok",
      result: { via: "page", kind: "video", durationSeconds: 2292 },
    });
  });

  it("leaves the kind out for a regular article", async () => {
    const { run } = setUp({ pages: { [url]: article } });

    const outcome = await run();

    expect(outcome.result).not.toHaveProperty("kind");
    expect(outcome.result).not.toHaveProperty("durationSeconds");
  });

  it("keeps the page's video kind when only its metadata is usable", async () => {
    const html = challenge.replace(
      "<head>",
      '<head><meta property="og:title" content="Clip"><meta property="og:description" content="A clip"><meta property="og:type" content="video.other"><meta property="og:video:duration" content="90">',
    );
    const { run } = setUp({ pages: { [url]: html } });

    expect(await run()).toMatchObject({
      status: "ok",
      result: { via: "metadata", kind: "video", durationSeconds: 90 },
    });
  });

  it("marks a challenge page limited after trying the page's own metadata", async () => {
    const { run, steps } = setUp({ pages: { [url]: challenge } });

    const outcome = await run();

    expect(outcome).toMatchObject({
      status: "limited",
      reason: "challenge_page",
      result: { via: "page", title: "Reddit" },
      tried: ["page", "oembed", "metadata"],
    });
    expect(steps).toEqual(["fetching_page", "extracting_text", "reading_metadata"]);
  });

  it("uses the page's metadata when it describes what the page hides", async () => {
    const html = challenge.replace(
      "<head>",
      '<head><meta property="og:title" content="Transparent corne"><meta property="og:description" content="My build">',
    );
    const { run } = setUp({ pages: { [url]: html } });

    expect(await run()).toMatchObject({
      status: "ok",
      result: { via: "metadata", title: "Transparent corne" },
    });
  });

  it("keeps the partial result with the most information", async () => {
    const { run } = setUp({
      pages: { [url]: challenge.replace("<title>Reddit</title>", "<title>Forum</title>") },
      sites: [forumSite(async () => ({ title: "forum.example", description: "Posted by u/ana" }))],
    });

    expect(await run()).toMatchObject({
      status: "limited",
      result: { via: "reddit", description: "Posted by u/ana" },
    });
  });

  it("does not look elsewhere when the page is gone", async () => {
    const gone = fetchError("fetch_http_4xx", "Gone", { httpStatus: 404 });
    const { run, fetched } = setUp({
      pages: { [url]: gone },
      fetchJson: async () => {
        throw new Error("must not be called");
      },
    });

    await expect(run(true)).rejects.toBe(gone);
    expect(fetched).toEqual([url]);
  });

  it("asks the archive only when the setting is on, and only for a blocked page", async () => {
    const snapshot = "https://web.archive.org/web/20261120031623id_/https://forum.example/t/1";
    const fetchJson: FetchJson = async () => ({
      archived_snapshots: { closest: { available: true, url: snapshot.replace("id_", "") } },
    });
    const off = setUp({ pages: { [url]: blocked }, fetchJson });
    const on = setUp({ pages: { [url]: blocked, [snapshot]: article }, fetchJson });

    await expect(off.run(false)).rejects.toBe(blocked);
    expect(await on.run(true)).toMatchObject({
      status: "ok",
      result: { via: "archive" },
      tried: ["page", "archive"],
    });
    expect(on.steps).toEqual(["fetching_page", "trying_archive"]);
  });

  it("gives back the page's error when nothing else worked", async () => {
    const fetchJson: FetchJson = async () => ({ archived_snapshots: {} });
    const { run } = setUp({ pages: { [url]: blocked }, fetchJson });

    await expect(run(true)).rejects.toBe(blocked);
  });
});

describe("image candidates", () => {
  it("lists the chosen result's image first, then the page's own images, without duplicates", async () => {
    const html = article.replace(
      "<head>",
      `<head><meta property="og:image" content="/og.png"><meta name="twitter:image" content="https://cdn.example/tw.jpg"><meta property="og:image:url" content="data:image/png;base64,AAAA">`,
    );
    const { run } = setUp({ pages: { [url]: html } });

    const outcome = await run();

    expect(outcome.imageCandidates).toEqual([
      "https://forum.example/og.png",
      "https://cdn.example/tw.jpg",
    ]);
  });

  it("puts a site adapter's image before the page's", async () => {
    const { run } = setUp({
      sites: [
        {
          name: "reddit",
          matches: () => true,
          run: async () => ({
            via: "reddit",
            title: "A real post",
            imageUrl: "https://i.example/post.jpg",
            contentMd: "",
            wordCount: 0,
          }),
        },
      ],
    });

    expect((await run()).imageCandidates).toEqual(["https://i.example/post.jpg"]);
  });
});
