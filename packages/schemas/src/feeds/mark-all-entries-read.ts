import { z } from "zod";

export const MarkAllEntriesRead = z.object({
  feedId: z.string().min(1).optional(),
  // When the user loaded the list: entries fetched after it stay unread.
  before: z.iso.datetime(),
});
export type MarkAllEntriesRead = z.infer<typeof MarkAllEntriesRead>;
