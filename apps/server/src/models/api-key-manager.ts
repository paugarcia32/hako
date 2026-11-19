import type {
  ApiKeySummary,
  CreateApiKeyInput,
  CreatedApiKey,
  UpdateApiKeyInput,
} from "@hako/schemas";

export type ApiKeyManager = {
  list(headers: Headers): Promise<ApiKeySummary[]>;
  create(headers: Headers, input: CreateApiKeyInput): Promise<CreatedApiKey>;
  update(headers: Headers, id: string, input: UpdateApiKeyInput): Promise<ApiKeySummary>;
  revoke(headers: Headers, id: string): Promise<void>;
};
