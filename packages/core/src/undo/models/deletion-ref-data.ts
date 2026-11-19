import { z } from "zod";

export const DeletionRefData = z.object({ deletionId: z.string() });
export type DeletionRefData = z.infer<typeof DeletionRefData>;
