import type { ItemStatus } from "./item-status.js";

export type ImportOptionsRecord = {
  duplicates: "skip" | "merge";
  folders: "projects" | "tags" | "ignore";
  projectId?: string;
  extraTag?: string;
  defaultStatus: ItemStatus;
  fetch: boolean;
};
