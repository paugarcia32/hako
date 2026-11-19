import type { TagStatus } from "@hako/db";

export type DuplicateCandidate = {
  id: string;
  name: string;
  status: TagStatus;
  itemCount: number;
  createdAt: Date;
};
