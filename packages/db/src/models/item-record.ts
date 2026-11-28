import type { EditableField } from "./editable-field.js";
import type { FetchStatus } from "./fetch-status.js";
import type { ItemContentJob } from "./item-content-job.js";
import type { ItemFile } from "./item-file.js";
import type { ItemImage } from "./item-image.js";
import type { ItemMetadata } from "./item-metadata.js";
import type { ItemStatus } from "./item-status.js";
import type { ItemType } from "./item-type.js";
import type { NoteCounts } from "./note-counts.js";
import type { ProjectRef } from "./project-ref.js";
import type { SourceFeedRef } from "./source-feed-ref.js";
import type { TitleSource } from "./title-source.js";

export type ItemRecord = ItemMetadata & {
  id: string;
  // Absent for file items.
  url?: string;
  urlNormalized?: string;
  title: string;
  titleSource: TitleSource;
  editedFields: EditableField[];
  type: ItemType;
  status: ItemStatus;
  project?: ProjectRef;
  tags: string[];
  suggestedTags: string[];
  createdBy: string;
  // Name of the API key that saved the item; absent for items you saved or when the key is gone.
  agentName?: string;
  sourceFeed?: SourceFeedRef;
  fetchStatus: FetchStatus;
  fetchError?: string;
  fetchedVia?: string;
  fetchTried?: string[];
  fetchedAt?: Date;
  image?: ItemImage;
  file?: ItemFile;
  // The latest content job of an item that is still pending or failed.
  contentJob?: ItemContentJob;
  wordCount?: number;
  // Only set when the item has notes.
  noteCounts?: NoteCounts;
  createdAt: Date;
  updatedAt: Date;
  readAt?: Date;
  archivedAt?: Date;
};
