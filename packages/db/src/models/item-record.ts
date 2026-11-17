import type { ItemStatus } from "./item-status.js";
import type { ItemType } from "./item-type.js";
import type { ProjectRef } from "./project-ref.js";

export type ItemRecord = {
  id: string;
  url: string;
  urlNormalized: string;
  title: string;
  type: ItemType;
  status: ItemStatus;
  project?: ProjectRef;
  tags: string[];
  source: string;
  createdAt: Date;
  updatedAt: Date;
  readAt?: Date;
  archivedAt?: Date;
};
