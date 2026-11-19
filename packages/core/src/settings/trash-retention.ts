import type { Repositories } from "@hako/db";
import { type TrashRetention, trashRetentions } from "./models/trash-retention.js";

export const trashRetentionKey = "trash.retentionDays";
export const defaultTrashRetention: TrashRetention = 30;
const dayMs = 24 * 60 * 60 * 1000;

export function readTrashRetention(repos: Pick<Repositories, "settings">): TrashRetention {
  const stored = repos.settings.get(trashRetentionKey);
  return trashRetentions.find((r) => r === stored) ?? defaultTrashRetention;
}

export function retentionCutoff(retention: Exclude<TrashRetention, "never">, now: Date): Date {
  return new Date(now.getTime() - retention * dayMs);
}

export function purgeDate(retention: TrashRetention, deletedAt: Date): Date | undefined {
  return retention === "never" ? undefined : new Date(deletedAt.getTime() + retention * dayMs);
}
