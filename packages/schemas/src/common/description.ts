import { z } from "zod";

export const Description = z.string().trim().max(1000);
export type Description = z.infer<typeof Description>;
