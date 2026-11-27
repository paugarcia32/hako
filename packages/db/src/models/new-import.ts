import type { ImportFormat } from "./import-format.js";

export type NewImport = {
  id: string;
  format: ImportFormat;
  csvProfile?: string;
  filename: string;
  bytes: number;
  createdBy: string;
  createdAt: Date;
};
