import { z } from "zod";

export const AgentSession = z.object({
  id: z.string(),
  startedAt: z.iso.datetime(),
  endedAt: z.iso.datetime(),
  size: z.number().int().positive(),
  position: z.number().int().positive(),
});
export type AgentSession = z.infer<typeof AgentSession>;
