import { z } from "zod";

export const TagCreator = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("user") }),
  z.object({ kind: z.literal("apiKey"), id: z.string(), name: z.string() }),
]);
export type TagCreator = z.infer<typeof TagCreator>;
