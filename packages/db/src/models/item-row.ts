import type { EditableField } from "./editable-field.js";
import type { FetchStatus } from "./fetch-status.js";
import type { ItemStatus } from "./item-status.js";
import type { ItemType } from "./item-type.js";
import type { TitleSource } from "./title-source.js";

export type ItemRow = {
  id: string;
  url?: string;
  urlNormalized?: string;
  title: string;
  titleSource: TitleSource;
  editedFields?: EditableField[];
  description?: string;
  imageUrl?: string;
  type: ItemType;
  status: ItemStatus;
  projectId?: string;
  createdBy: string;
  sourceFeedId?: string;
  fetchStatus: FetchStatus;
  createdAt: Date;
  updatedAt: Date;
  readAt?: Date;
  archivedAt?: Date;
};
