import type { ImportOptions } from "@hako/schemas";

export type ImportFormValues = {
  duplicates: ImportOptions["duplicates"];
  folders: ImportOptions["folders"];
  // "none" when every item keeps its own folders.
  projectId: string;
  extraTag: string;
  defaultStatus: ImportOptions["defaultStatus"];
  fetch: boolean;
};
