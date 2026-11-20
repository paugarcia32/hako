import type { FetchStatus } from "./fetch-status.js";
import type { ItemType } from "./item-type.js";

export type ItemFetchState = {
  type: ItemType;
  fetchStatus: FetchStatus;
  fetchError?: string;
  fetchedVia?: string;
  updatedAt: Date;
};
