import { z } from "zod";

export const SetupStatusResponse = z.object({ needsSetup: z.boolean() });
export type SetupStatusResponse = z.infer<typeof SetupStatusResponse>;
