import { z } from "zod";

export const ItemImageChangedData = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  wasEdited: z.boolean(),
});
export type ItemImageChangedData = z.infer<typeof ItemImageChangedData>;
