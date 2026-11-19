import { z } from "zod";

const Count = z.number().int().nonnegative();

export const DeleteProjectResult = z.union([
  z.object({ deletionId: z.string(), itemsUnassigned: Count }),
  z.object({ deletionId: z.string(), itemsTrashed: Count }),
]);
export type DeleteProjectResult = z.infer<typeof DeleteProjectResult>;
