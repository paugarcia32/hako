import { z } from "zod";

export const PinboardBookmark = z.object({
  href: z.string(),
  description: z.string().optional(),
  extended: z.string().optional(),
  tags: z.string().optional(),
  time: z.string().optional(),
  toread: z.string().optional(),
});
export type PinboardBookmark = z.infer<typeof PinboardBookmark>;
