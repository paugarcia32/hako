import { z } from "zod";

export function fieldChangeSchema<T extends z.ZodType>(value: T) {
  return z.object({ from: value.optional(), to: value.optional() });
}
