import { z } from "zod";

export const BrokenRef = z.object({
  key: z.enum(["tag", "project", "source"]),
  value: z.string(),
});
export type BrokenRef = z.infer<typeof BrokenRef>;
