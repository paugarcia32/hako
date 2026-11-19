import { z } from "zod";

export const ItemCreatedData = z.object({ createdTags: z.array(z.string()).optional() });
export type ItemCreatedData = z.infer<typeof ItemCreatedData>;
