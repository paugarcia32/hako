import { tagStatuses } from "@hako/db";
import { z } from "zod";

export const TagLinkData = z.object({ itemId: z.string(), createdAt: z.iso.datetime() });
export type TagLinkData = z.infer<typeof TagLinkData>;

export const DeletedTagData = z.object({
  id: z.string().optional(),
  name: z.string(),
  description: z.string().optional(),
  createdBy: z.string(),
  status: z.enum(tagStatuses),
  createdAt: z.iso.datetime(),
  links: z.array(TagLinkData),
});
export type DeletedTagData = z.infer<typeof DeletedTagData>;
