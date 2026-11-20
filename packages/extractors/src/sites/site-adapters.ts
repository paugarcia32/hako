import type { SiteAdapter } from "../models/site-adapter.js";
import { githubAdapter } from "./github.js";
import { hackerNewsAdapter } from "./hacker-news.js";
import { redditAdapter } from "./reddit.js";
import { xAdapter } from "./x.js";

// Adding a site: one file in this folder (with fixtures and tests) and one line here.
export const siteAdapters: SiteAdapter[] = [
  redditAdapter,
  hackerNewsAdapter,
  githubAdapter,
  xAdapter,
];
