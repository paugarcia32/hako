import { z } from "zod";

// Hako routes answer `{ error: { code, message } }`; Better Auth's own routes answer `{ code, message }`.
export const ApiErrorBody = z.union([
  z.object({
    error: z.object({ code: z.string(), message: z.string(), details: z.unknown().optional() }),
  }),
  z.object({ code: z.string().optional(), message: z.string() }),
]);
export type ApiErrorBody = z.infer<typeof ApiErrorBody>;
