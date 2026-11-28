import type { SiteAdapter } from "../models/site-adapter.js";
import { githubAdapter } from "./github.js";
import { hackerNewsAdapter } from "./hacker-news.js";
import { redditAdapter } from "./reddit.js";
import { xAdapter } from "./x.js";

export const siteAdapters: SiteAdapter[] = [
  redditAdapter,
  hackerNewsAdapter,
  githubAdapter,
  xAdapter,
];
