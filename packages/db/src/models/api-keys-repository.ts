import type { ApiKeyRef } from "./api-key-ref.js";

export type ApiKeysRepository = {
  findByNames(names: string[]): ApiKeyRef[];
  findByIds(ids: string[]): ApiKeyRef[];
  list(): ApiKeyRef[];
};
