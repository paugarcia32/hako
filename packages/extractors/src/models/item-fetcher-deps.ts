import type { ExtractArticle } from "./extract-article.js";
import type { FetchJson } from "./fetch-json.js";
import type { FetchPage } from "./fetch-page.js";
import type { SiteAdapter } from "./site-adapter.js";

export type ItemFetcherDeps = {
  fetchPage: FetchPage;
  fetchJson: FetchJson;
  extractArticle: ExtractArticle;
  // Defaults to every adapter in `src/sites/`.
  sites?: SiteAdapter[];
};
