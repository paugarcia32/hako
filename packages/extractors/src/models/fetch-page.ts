import type { FetchPageOptions } from "./fetch-page-options.js";
import type { FetchedPage } from "./fetched-page.js";

export type FetchPage = (url: string, options?: FetchPageOptions) => Promise<FetchedPage>;
