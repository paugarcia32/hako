import type { EditableField } from "./editable-field.js";
import type { FetchStatus } from "./fetch-status.js";
import type { ItemStatus } from "./item-status.js";
import type { ItemType } from "./item-type.js";
import type { TitleSource } from "./title-source.js";

export type ItemRow = {
  id: string;
  // Absent for file items.
  url?: string;
  urlNormalized?: string;
  title: string;
  titleSource: TitleSource;
  // Defaults to none on insert.
  editedFields?: EditableField[];
  description?: string;
  // The image a page (or an imported file) points at; stored by the image job.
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
