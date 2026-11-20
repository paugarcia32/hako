import type { Store } from "@hako/db";
import type { FetchItem } from "@hako/extractors";

export type FetchItemHandlerDeps = {
  store: Store;
  fetchItem: FetchItem;
  now(): Date;
};
