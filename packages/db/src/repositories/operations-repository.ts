import { eq } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { OperationRecord } from "../models/operation-record.js";
import type { OperationsRepository } from "../models/operations-repository.js";
import { operations } from "../schema/items.js";

function toRecord({ undoOf, undoneAt, ...row }: typeof operations.$inferSelect): OperationRecord {
  const record: OperationRecord = row;
  if (undoOf !== null) record.undoOf = undoOf;
  if (undoneAt !== null) record.undoneAt = undoneAt;
  return record;
}

export function createOperationsRepository(db: DbExecutor): OperationsRepository {
  return {
    insert(operation) {
      db.insert(operations).values(operation).run();
    },

    findById(id) {
      const row = db.select().from(operations).where(eq(operations.id, id)).get();
      return row && toRecord(row);
    },

    setLabel(id, label) {
      db.update(operations).set({ label }).where(eq(operations.id, id)).run();
    },

    markUndone(id, at) {
      db.update(operations).set({ undoneAt: at }).where(eq(operations.id, id)).run();
    },

    delete(id) {
      db.delete(operations).where(eq(operations.id, id)).run();
    },
  };
}
