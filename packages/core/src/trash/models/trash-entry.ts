import type { DeletionSummary, TrashedItemRecord } from "@hako/db";

export type TrashEntry = DeletionSummary & {
  preview: TrashedItemRecord[];
  purgeAt?: Date;
};
