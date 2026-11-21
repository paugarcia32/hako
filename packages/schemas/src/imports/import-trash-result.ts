import { z } from "zod";

export const ImportTrashResult = z.object({ trashed: z.number().int().nonnegative() });
export type ImportTrashResult = z.infer<typeof ImportTrashResult>;
