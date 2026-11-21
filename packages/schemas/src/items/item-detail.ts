import { z } from "zod";
import { EditableField } from "./editable-field.js";
import { ItemFetch } from "./item-fetch.js";
import { ItemSummary } from "./item-summary.js";
import { ItemTranscript } from "./item-transcript.js";

export const ItemDetail = ItemSummary.extend({
  contentMd: z.string().optional(),
  author: z.string().optional(),
  publishedAt: z.iso.datetime().optional(),
  transcript: ItemTranscript.optional(),
  wordCount: z.number().int().nonnegative().optional(),
  fetch: ItemFetch.optional(),
  // Ways Hako tried in the last fetch, in order (`page`, `oembed`, `metadata`…). Kept on the item.
  fetchTried: z.array(z.string()).optional(),
  editedFields: z.array(EditableField),
});
export type ItemDetail = z.infer<typeof ItemDetail>;
