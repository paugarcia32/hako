import type { TagStatus } from "./tag-status.js";

export type TagRecord = {
  id: string;
  name: string;
  description?: string;
  createdBy: string;
  status: TagStatus;
  createdAt: Date;
  updatedAt: Date;
};
