import { z } from "zod";

export const SourceFeedRef = z.object({ id: z.string(), title: z.string() });
export type SourceFeedRef = z.infer<typeof SourceFeedRef>;
