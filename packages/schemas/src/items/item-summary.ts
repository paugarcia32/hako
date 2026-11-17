import { z } from "zod";
import { ProjectRef } from "../projects/project-ref.js";
import { ItemStatus } from "./item-status.js";
import { ItemType } from "./item-type.js";

export const ItemSummary = z.object({
  id: z.string(),
  url: z.string(),
  title: z.string(),
  type: ItemType,
  status: ItemStatus,
  project: ProjectRef.optional(),
  tags: z.array(z.string()),
  source: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  readAt: z.iso.datetime().optional(),
  archivedAt: z.iso.datetime().optional(),
});
export type ItemSummary = z.infer<typeof ItemSummary>;
