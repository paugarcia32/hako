import { z } from "zod";
import { SessionDevice } from "./session-device.js";

export const SessionSummary = z.object({
  id: z.string(),
  device: SessionDevice,
  ipAddress: z.string().optional(),
  createdAt: z.iso.datetime(),
  lastActiveAt: z.iso.datetime(),
  current: z.boolean(),
});
export type SessionSummary = z.infer<typeof SessionSummary>;
