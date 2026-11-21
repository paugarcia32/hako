import type { ItemStatus } from "@hako/schemas";
import type { DroppedFields } from "./dropped-fields.js";

export type ParsedEntry = {
  url: string;
  title?: string;
  note?: string;
  description?: string;
  imageUrl?: string;
  tags: string[];
  folders: string[];
  addedAt?: Date;
  status?: ItemStatus;
  dropped: DroppedFields;
};
