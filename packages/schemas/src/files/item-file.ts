import { z } from "zod";
import { FileKind } from "./file-kind.js";

export const ItemFile = z.object({
  kind: FileKind,
  mimeType: z.string(),
  bytes: z.number().int().nonnegative(),
  pageCount: z.number().int().nonnegative().optional(),
  originUrl: z.string().optional(),
});
export type ItemFile = z.infer<typeof ItemFile>;
