import { ApiKeyListResponse, type CreateApiKeyInput, CreatedApiKey } from "@hako/schemas";
import { deleteResource, getJson, postJson } from "./request.js";

export async function listApiKeys(signal?: AbortSignal) {
  return (await getJson("/api/api-keys", ApiKeyListResponse, signal)).apiKeys;
}

export function createApiKey(input: CreateApiKeyInput) {
  return postJson("/api/api-keys", input, CreatedApiKey);
}

export function revokeApiKey(id: string) {
  return deleteResource(`/api/api-keys/${encodeURIComponent(id)}`);
}
