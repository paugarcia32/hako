import type { ActivityRecord } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";
import type { OperationScope } from "../../operations/models/operation-scope.js";

export type InverseContext = {
  op: OperationScope;
  row: ActivityRecord;
  enqueue: EnqueueJob;
  // The deletion that items trashed again by this undo go to when theirs is gone.
  fallbackDeletion(): string;
};
