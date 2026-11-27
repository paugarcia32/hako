import { z } from "zod";
import { FileKind } from "./file-kind.js";

// The original of a file item. `originUrl` is the URL it was saved from, if any.
export const ItemFile = z.object({
  kind: FileKind,
  mimeType: z.string(),
  bytes: z.number().int().nonnegative(),
  pageCount: z.number().int().nonnegative().optional(),
  originUrl: z.string().optional(),
});
export type ItemFile = z.infer<typeof ItemFile>;
