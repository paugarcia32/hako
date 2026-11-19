import { z } from "zod";

export const ExpiringTrashQuery = z.object({
  retentionDays: z.coerce.number().pipe(z.union([z.literal(7), z.literal(30), z.literal(90)])),
});
export type ExpiringTrashQuery = z.infer<typeof ExpiringTrashQuery>;
