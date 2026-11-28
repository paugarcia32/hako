import type { ItemFetchOptions } from "./item-fetch-options.js";
import type { ItemFetchOutcome } from "./item-fetch-outcome.js";

export type FetchItem = (url: string, options: ItemFetchOptions) => Promise<ItemFetchOutcome>;
