import type { Actor } from "../../auth/models/actor.js";
import type { ExportDownload } from "./export-download.js";
import type { ExportInput } from "./export-input.js";
import type { ExportView } from "./export-view.js";

export type ExportService = {
  create(actor: Actor, input: ExportInput): ExportView;
  list(): ExportView[];
  get(id: string): ExportView;
  cancel(actor: Actor, id: string): Promise<ExportView>;
  download(id: string): Promise<ExportDownload>;
};
