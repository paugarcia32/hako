import type { TimeIdCursor } from "./time-id-cursor.js";

export type AgentOperationQuery = {
  actor: string;
  gapMs: number;
  after?: TimeIdCursor;
  limit: number;
};
