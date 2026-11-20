import type { FetchedFeed } from "@hako/extractors";
import type { TestFeedPost } from "./models/test-feed-post.js";
import type { TestFeedServer } from "./models/test-feed-server.js";

const escapeXml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function rssDocument(title: string, posts: TestFeedPost[]): string {
  const items = posts.map((p) => {
    const parts = [`<guid isPermaLink="false">${escapeXml(p.guid)}</guid>`];
    parts.push(`<title>${escapeXml(p.title ?? p.guid)}</title>`);
    if (p.url !== "")
      parts.push(`<link>${escapeXml(p.url ?? `https://blog.example.com/${p.guid}`)}</link>`);
    if (p.publishedAt) parts.push(`<pubDate>${p.publishedAt.toUTCString()}</pubDate>`);
    return `<item>${parts.join("")}</item>`;
  });
  return `<?xml version="1.0"?><rss version="2.0"><channel><title>${escapeXml(title)}</title>
    <link>https://blog.example.com/</link><description>Test feed</description>
    ${items.join("\n")}</channel></rss>`;
}

export function rssResponse(
  url: string,
  title: string,
  posts: TestFeedPost[],
  extra: { etag?: string; redirectedFrom?: boolean } = {},
): FetchedFeed {
  return {
    kind: "fetched",
    url,
    redirectedPermanently: extra.redirectedFrom ?? false,
    body: rssDocument(title, posts),
    contentType: "application/rss+xml",
    ...(extra.etag && { etag: extra.etag }),
  };
}

export function posts(count: number, start = new Date("2026-01-01T00:00:00Z")): TestFeedPost[] {
  return Array.from({ length: count }, (_, i) => ({
    guid: `post-${i + 1}`,
    title: `Post ${i + 1}`,
    publishedAt: new Date(start.getTime() - i * 60 * 60 * 1000),
  }));
}

export function createFeedServer(): TestFeedServer {
  const server: TestFeedServer = {
    routes: new Map(),
    requests: [],
    async fetchFeed(url, conditional = {}) {
      server.requests.push({ url, ...conditional });
      const route = server.routes.get(url);
      if (!route) throw new Error(`No test route for ${url}`);
      if (route instanceof Error) throw route;
      return route;
    },
  };
  return server;
}
