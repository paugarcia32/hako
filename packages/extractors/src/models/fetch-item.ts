import type { ItemFetchOptions } from "./item-fetch-options.js";
import type { ItemFetchOutcome } from "./item-fetch-outcome.js";

// Throws the page's fetch error when no strategy found anything.
export type FetchItem = (url: string, options: ItemFetchOptions) => Promise<ItemFetchOutcome>;
