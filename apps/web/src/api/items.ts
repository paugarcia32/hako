import {
  type CreateItemInput,
  ItemDetail,
  type ItemListQuery,
  ItemListResponse,
  ItemSummary,
  type UpdateItemInput,
} from "@hako/schemas";
import { deleteResource, getJson, patchJson, postJson, postJsonWithStatus } from "./request.js";

const itemPath = (id: string) => `/api/items/${encodeURIComponent(id)}`;

export function listItems(query: ItemListQuery, signal?: AbortSignal) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const search = params.size > 0 ? `?${params}` : "";
  return getJson(`/api/items${search}`, ItemListResponse, signal);
}

export function getItem(id: string, signal?: AbortSignal) {
  return getJson(itemPath(id), ItemDetail, signal);
}

export async function saveItem(input: CreateItemInput) {
  const { status, data } = await postJsonWithStatus("/api/items", input, ItemSummary);
  return { item: data, created: status === 201 };
}

export function updateItem(id: string, input: UpdateItemInput) {
  return patchJson(itemPath(id), input, ItemSummary);
}

export function refetchItem(id: string) {
  return postJson(`${itemPath(id)}/refetch`, {}, ItemSummary);
}

export function deleteItem(id: string) {
  return deleteResource(itemPath(id));
}
