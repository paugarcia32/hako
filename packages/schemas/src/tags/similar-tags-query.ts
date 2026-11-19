import { z } from "zod";
import { TagName } from "./tag-name.js";

export const SimilarTagsQuery = z.object({ name: TagName });
export type SimilarTagsQuery = z.infer<typeof SimilarTagsQuery>;
