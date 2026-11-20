import type { ItemMetadata } from "./item-metadata.js";
import type { ItemType } from "./item-type.js";
import type { TitleSource } from "./title-source.js";

export type ItemFetchResult = ItemMetadata & {
  title: string;
  titleSource: TitleSource;
  type: ItemType;
  // `limited` carries its reason in `fetchError`.
  fetchStatus: "ok" | "limited";
  fetchError?: string;
  fetchedVia?: string;
  fetchTried?: string[];
  fetchedAt: Date;
  updatedAt: Date;
};
