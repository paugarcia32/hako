import type { ItemStatus } from "./item-status.js";
import type { ItemType } from "./item-type.js";

export type ItemRow = {
  id: string;
  url: string;
  urlNormalized: string;
  title: string;
  type: ItemType;
  status: ItemStatus;
  projectId?: string;
  source: string;
  createdAt: Date;
  updatedAt: Date;
  readAt?: Date;
  archivedAt?: Date;
};
