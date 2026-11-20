import type { EditableField, ItemStatus, TitleSource } from "@hako/db";
import type { ProjectChange } from "./project-change.js";

export type ItemRevision = {
  title?: string;
  titleSource?: TitleSource;
  // An empty string clears it.
  description?: string;
  url?: string;
  // Set as is (undo); otherwise edited title and description are added to the list.
  editedFields?: EditableField[];
  status?: ItemStatus;
  project?: ProjectChange;
  addTags?: string[];
  removeTags?: string[];
  // Recorded on the row, e.g. "project.deleted" when a project deletion unassigns the item.
  reason?: string;
};
