import type { TimeIdCursor } from "./time-id-cursor.js";

export type AgentFeedQuery = {
  // One `apiKey:` actor; every one when left out.
  actor?: string;
  since?: Date;
  gapMs: number;
  after?: TimeIdCursor;
  limit: number;
};
