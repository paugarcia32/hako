import { z } from "zod";

// The other way to change an item's image is a multipart upload with a `file` field.
export const SetItemImageUrlInput = z.object({
  url: z.url({ protocol: /^https?$/ }).max(2048),
});
export type SetItemImageUrlInput = z.infer<typeof SetItemImageUrlInput>;
