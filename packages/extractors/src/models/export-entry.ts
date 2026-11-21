import type { ItemStatus } from "@hako/schemas";

export type ExportEntry = {
  url: string;
  title?: string;
  note?: string;
  tags: string[];
  folders: string[];
  createdAt: Date;
  updatedAt?: Date;
  status: ItemStatus;
};
