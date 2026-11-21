import { z } from "zod";
import { SessionSummary } from "./session-summary.js";

export const SessionListResponse = z.object({ sessions: z.array(SessionSummary) });
export type SessionListResponse = z.infer<typeof SessionListResponse>;
