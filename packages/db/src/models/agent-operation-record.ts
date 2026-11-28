import type { OperationRecord } from "./operation-record.js";
import type { OperationSessionRecord } from "./operation-session-record.js";

export type AgentOperationRecord = Omit<OperationRecord, "sessionId"> & {
  session: OperationSessionRecord;
};
