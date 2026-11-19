import { z } from "zod";

export const ExpiringTrashResponse = z.object({ itemCount: z.number().int().nonnegative() });
export type ExpiringTrashResponse = z.infer<typeof ExpiringTrashResponse>;
