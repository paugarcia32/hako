import { z } from "zod";

// Activity data of `item.image_set` and `item.image_removed`: asset ids (absent = no image).
export const ItemImageChangedData = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  wasEdited: z.boolean(),
});
export type ItemImageChangedData = z.infer<typeof ItemImageChangedData>;
