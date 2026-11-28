import type { ActivityRecord } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";
import type { OperationScope } from "../../operations/models/operation-scope.js";

export type InverseContext = {
  op: OperationScope;
  row: ActivityRecord;
  enqueue: EnqueueJob;
  fallbackDeletion(): string;
};
