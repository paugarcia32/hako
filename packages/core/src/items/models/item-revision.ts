import type { EditableField, ItemStatus, TitleSource } from "@hako/db";
import type { ProjectChange } from "./project-change.js";

export type ItemRevision = {
  title?: string;
  titleSource?: TitleSource;
  description?: string;
  url?: string;
  editedFields?: EditableField[];
  status?: ItemStatus;
  project?: ProjectChange;
  addTags?: string[];
  removeTags?: string[];
  // Recorded on the row, e.g. "project.deleted" when a project deletion unassigns the item.
  reason?: string;
};
