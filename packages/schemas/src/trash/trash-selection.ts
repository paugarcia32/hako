import { z } from "zod";

const Ids = z.array(z.string().min(1)).max(1000);

export const TrashSelection = z
  .object({ deletionIds: Ids.optional(), itemIds: Ids.optional() })
  .refine((s) => (s.deletionIds?.length ?? 0) + (s.itemIds?.length ?? 0) > 0, {
    message: "Pass at least one deletion or item id",
  });
export type TrashSelection = z.infer<typeof TrashSelection>;
