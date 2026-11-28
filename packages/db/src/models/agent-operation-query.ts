import type { TimeIdCursor } from "./time-id-cursor.js";

export type AgentOperationQuery = {
  actor: string;
  after?: TimeIdCursor;
  limit: number;
};
