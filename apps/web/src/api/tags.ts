import { TagListResponse, TagSummary, type UpdateTagInput } from "@hako/schemas";
import { deleteResource, getJson, patchJson } from "./request.js";

const tagPath = (id: string) => `/api/tags/${encodeURIComponent(id)}`;

export async function listTags(signal?: AbortSignal) {
  return (await getJson("/api/tags", TagListResponse, signal)).tags;
}

export function updateTag(id: string, input: UpdateTagInput) {
  return patchJson(tagPath(id), input, TagSummary);
}

export function deleteTag(id: string) {
  return deleteResource(tagPath(id));
}
