import type { ItemStatus, TitleSource } from "@hako/db";
import type { ProjectChange } from "./project-change.js";

export type ItemRevision = {
  title?: string;
  titleSource?: TitleSource;
  status?: ItemStatus;
  project?: ProjectChange;
  addTags?: string[];
  removeTags?: string[];
};
