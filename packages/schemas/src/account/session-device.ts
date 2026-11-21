import { z } from "zod";

export const SessionDevice = z.object({ browser: z.string(), os: z.string() });
export type SessionDevice = z.infer<typeof SessionDevice>;
