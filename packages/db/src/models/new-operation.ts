import type { OperationRecord } from "./operation-record.js";

export type NewOperation = Omit<OperationRecord, "sessionId">;
