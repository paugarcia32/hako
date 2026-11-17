import type { FetchedPage } from "./fetched-page.js";

export type FetchPage = (url: string) => Promise<FetchedPage>;
