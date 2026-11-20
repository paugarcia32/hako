import type { FetchStatus } from "./fetch-status.js";
import type { ItemMetadata } from "./item-metadata.js";
import type { ItemStatus } from "./item-status.js";
import type { ItemType } from "./item-type.js";
import type { ProjectRef } from "./project-ref.js";
import type { SourceFeedRef } from "./source-feed-ref.js";
import type { TitleSource } from "./title-source.js";

export type ItemRecord = ItemMetadata & {
  id: string;
  url: string;
  urlNormalized: string;
  title: string;
  titleSource: TitleSource;
  type: ItemType;
  status: ItemStatus;
  project?: ProjectRef;
  tags: string[];
  suggestedTags: string[];
  source: string;
  sourceFeed?: SourceFeedRef;
  fetchStatus: FetchStatus;
  fetchError?: string;
  fetchedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  readAt?: Date;
  archivedAt?: Date;
};
