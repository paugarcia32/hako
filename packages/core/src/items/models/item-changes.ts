import type { ItemStatus } from "@hako/db";
import type { ProjectChange } from "./project-change.js";

export type ItemChanges = {
  title?: string;
  // An empty string clears it.
  description?: string;
  url?: string;
  status?: ItemStatus;
  project?: ProjectChange;
  tags?: string[];
};
