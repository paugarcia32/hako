import { z } from "zod";

export const DeleteItemResponse = z.object({ deletionId: z.string() });
export type DeleteItemResponse = z.infer<typeof DeleteItemResponse>;
