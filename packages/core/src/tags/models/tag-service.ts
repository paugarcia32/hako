import type {
  CreateTagInput,
  MergePreview,
  MergeTagsInput,
  TagListQuery,
  UpdateTagInput,
} from "@hako/schemas";
import type { Actor } from "../../auth/models/actor.js";
import type { TagDetails } from "./tag-details.js";
import type { TagDuplicatePair } from "./tag-duplicate-pair.js";

export type TagService = {
  list(query?: TagListQuery): TagDetails[];
  duplicates(): TagDuplicatePair<TagDetails>[];
  similar(name: string): TagDetails[];
  create(actor: Actor, input: CreateTagInput): TagDetails;
  update(actor: Actor, id: string, input: UpdateTagInput): TagDetails;
  previewMerge(input: MergeTagsInput): MergePreview;
  merge(actor: Actor, input: MergeTagsInput): TagDetails;
  delete(actor: Actor, ids: string[]): void;
  accept(actor: Actor, ids: string[]): TagDetails[];
  reject(actor: Actor, ids: string[]): void;
  dismissDuplicate(actor: Actor, tagIds: [string, string]): void;
};
