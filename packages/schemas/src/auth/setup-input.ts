import { z } from "zod";

export const minPasswordLength = 8;

export const SetupInput = z.object({
  email: z.email(),
  password: z.string().min(minPasswordLength).max(128),
});
export type SetupInput = z.infer<typeof SetupInput>;
