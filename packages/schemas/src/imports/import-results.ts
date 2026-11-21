import { z } from "zod";

const count = z.number().int().nonnegative();

export const ImportResults = z.object({
  pending: count,
  created: count,
  merged: count,
  skipped: count,
  restored: count,
  invalid: count,
  failed: count,
});
export type ImportResults = z.infer<typeof ImportResults>;
