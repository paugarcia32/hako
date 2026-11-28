import { z } from "zod";
import { ProjectRef } from "../projects/project-ref.js";
import { DeletionKind } from "./deletion-kind.js";
import { TrashedItem } from "./trashed-item.js";

export const TrashEntry = z.object({
  id: z.string(),
  kind: DeletionKind,
  // "user" or "apiKey:<id>", like the source of an item.
  actor: z.string(),
  itemCount: z.number().int().nonnegative(),
  project: ProjectRef.optional(),
  preview: z.array(TrashedItem),
  createdAt: z.iso.datetime(),
  purgeAt: z.iso.datetime().optional(),
});
export type TrashEntry = z.infer<typeof TrashEntry>;
