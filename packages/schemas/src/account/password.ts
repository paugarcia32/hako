import { z } from "zod";

export const minPasswordLength = 8;
export const maxPasswordLength = 128;

export const Password = z.string().min(minPasswordLength).max(maxPasswordLength);
export type Password = z.infer<typeof Password>;
