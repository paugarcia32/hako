import {
  createItemFetcher,
  type ExtractArticle,
  type FetchApi,
  type FetchItem,
  type FetchJson,
  type FetchPage,
  extractArticle as realExtractArticle,
} from "@hako/extractors";

const noJson: FetchJson = async (url) => {
  throw new Error(`Tests do not use the network (tried to fetch ${url})`);
};

const noApi: FetchApi = async (input) => {
  throw new Error(`Tests do not use the network (tried to fetch ${String(input)})`);
};

// The item fetcher over a fake page: no site adapters, no JSON APIs.
export function pageItemFetcher(
  fetchPage: FetchPage,
  extractArticle: ExtractArticle = realExtractArticle,
  fetchJson: FetchJson = noJson,
): FetchItem {
  return createItemFetcher({ fetchPage, fetchJson, fetchApi: noApi, extractArticle, sites: [] });
}
