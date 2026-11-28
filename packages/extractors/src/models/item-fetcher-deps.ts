import type { ExtractArticle } from "./extract-article.js";
import type { ExtractionLogger } from "./extraction-logger.js";
import type { FetchApi } from "./fetch-api.js";
import type { FetchJson } from "./fetch-json.js";
import type { FetchPage } from "./fetch-page.js";
import type { SiteAdapter } from "./site-adapter.js";

export type ItemFetcherDeps = {
  fetchPage: FetchPage;
  fetchJson: FetchJson;
  fetchApi: FetchApi;
  extractArticle: ExtractArticle;
  sites?: SiteAdapter[];
  logger?: ExtractionLogger;
};
