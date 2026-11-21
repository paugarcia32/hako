import type { AgentOperationRecord } from "./agent-operation-record.js";
import type { TimeIdCursor } from "./time-id-cursor.js";

export type AgentOperationPage = { operations: AgentOperationRecord[]; next?: TimeIdCursor };
