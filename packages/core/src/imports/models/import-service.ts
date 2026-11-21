import type { ImportOptionsRecord } from "@hako/db";
import type { Actor } from "../../auth/models/actor.js";
import type { ImportDetailView } from "./import-detail-view.js";
import type { ImportEntryFilter } from "./import-entry-filter.js";
import type { ImportEntryPageView } from "./import-entry-page-view.js";
import type { ImportUpload } from "./import-upload.js";
import type { ImportView } from "./import-view.js";

export type ImportService = {
  upload(actor: Actor, upload: ImportUpload): Promise<ImportView>;
  list(): ImportView[];
  get(id: string): ImportDetailView;
  entries(id: string, filter: ImportEntryFilter): ImportEntryPageView;
  start(actor: Actor, id: string, options: ImportOptionsRecord): ImportView;
  cancel(actor: Actor, id: string): Promise<ImportView>;
  trashItems(actor: Actor, id: string): { trashed: number };
};
