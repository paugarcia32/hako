import type { Store } from "@hako/db";
import type { ExtractArticle, FetchPage } from "@hako/extractors";

export type FetchItemHandlerDeps = {
  store: Store;
  fetchPage: FetchPage;
  extractArticle: ExtractArticle;
  now(): Date;
};
