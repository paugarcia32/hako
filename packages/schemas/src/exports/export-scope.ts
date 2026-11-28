import { z } from "zod";

export const ExportScope = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("library") }),
  z.object({ kind: z.literal("project"), projectId: z.string().min(1) }),
  z.object({ kind: z.literal("query"), query: z.string().trim().min(1).max(1000) }),
]);
export type ExportScope = z.infer<typeof ExportScope>;
