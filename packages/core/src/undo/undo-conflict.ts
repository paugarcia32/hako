import type { ActivityRecord } from "@hako/db";
import type { z } from "zod";
import { ConflictError } from "../errors.js";

export function undoConflict(row: ActivityRecord, message: string, name?: string): ConflictError {
  return new ConflictError("undo_conflict", `Can't undo: ${message}`, {
    targetType: row.targetType,
    targetId: row.targetId,
    ...(name !== undefined && { name }),
  });
}

export function parseData<T extends z.ZodType>(row: ActivityRecord, schema: T): z.infer<T> {
  const parsed = schema.safeParse(row.data);
  if (!parsed.success) throw undoConflict(row, "this change was recorded without what undo needs");
  return parsed.data;
}
