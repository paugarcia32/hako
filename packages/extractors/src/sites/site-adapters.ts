import type { SiteAdapter } from "../models/site-adapter.js";
import type { StrategyName } from "../models/strategy-name.js";
import type { StrategyResult } from "../models/strategy-result.js";
import { githubAdapter } from "./github.js";
import { hackerNewsAdapter } from "./hacker-news.js";
import { instagramAdapter } from "./instagram.js";
import { redditAdapter } from "./reddit.js";
import { xAdapter } from "./x.js";

export const siteAdapters: SiteAdapter[] = [
  redditAdapter,
  hackerNewsAdapter,
  githubAdapter,
  xAdapter,
  instagramAdapter,
];

const siteNames = new Set<StrategyName>(siteAdapters.map((adapter) => adapter.name));

// A site adapter returns only the post itself, so its text is the content however short it is.
export function isSiteResult(result: StrategyResult): boolean {
  return siteNames.has(result.via);
}
