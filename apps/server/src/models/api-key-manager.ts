import type { ApiKeySummary, CreateApiKeyInput, CreatedApiKey } from "@hako/schemas";

export type ApiKeyManager = {
  list(headers: Headers): Promise<ApiKeySummary[]>;
  create(headers: Headers, input: CreateApiKeyInput): Promise<CreatedApiKey>;
  revoke(headers: Headers, id: string): Promise<void>;
};
