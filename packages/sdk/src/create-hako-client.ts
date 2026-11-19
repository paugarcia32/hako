import {
  ApiKeyListResponse,
  type CreateApiKeyInput,
  CreatedApiKey,
  type CreateItemInput,
  type CreateProjectInput,
  type CreateSmartView,
  HealthResponse,
  ItemDetail,
  type ItemListQuery,
  ItemListResponse,
  ItemSummary,
  MeResponse,
  ProjectListResponse,
  ProjectSummary,
  SessionResponse,
  type SetupInput,
  SetupStatusResponse,
  type SignInInput,
  SmartView,
  SmartViewCounts,
  SmartViewListResponse,
  TagListResponse,
  TagSummary,
  type UpdateItemInput,
  type UpdateProjectInput,
  type UpdateSmartView,
  type UpdateTagInput,
} from "@hako/schemas";
import { z } from "zod";
import { createTransport } from "./create-transport.js";
import { itemListParams } from "./item-list-params.js";
import type { HakoClientOptions } from "./models/hako-client-options.js";
import type { SaveItemResult } from "./models/save-item-result.js";

const Ignored = z.unknown();
const resource = (base: string) => (id: string) => `${base}/${encodeURIComponent(id)}`;
const itemPath = resource("/api/items");
const projectPath = resource("/api/projects");
const tagPath = resource("/api/tags");
const apiKeyPath = resource("/api/api-keys");
const smartViewPath = resource("/api/smart-views");

export function createHakoClient(options: HakoClientOptions) {
  const http = createTransport(options);

  return {
    health: (signal?: AbortSignal) => http.json("/api/health", HealthResponse, { signal }),
    me: (signal?: AbortSignal) => http.json("/api/me", MeResponse, { signal }),

    auth: {
      setupStatus: (signal?: AbortSignal) =>
        http.json("/api/setup/status", SetupStatusResponse, { signal }),
      session: (signal?: AbortSignal) =>
        http.json("/api/auth/get-session", SessionResponse, { signal }),
      async signUp(input: SetupInput): Promise<void> {
        const body = { ...input, name: input.email };
        await http.json("/api/auth/sign-up/email", Ignored, { method: "POST", body });
      },
      async signIn(input: SignInInput): Promise<void> {
        await http.json("/api/auth/sign-in/email", Ignored, { method: "POST", body: input });
      },
      async signOut(): Promise<void> {
        await http.json("/api/auth/sign-out", Ignored, { method: "POST", body: {} });
      },
    },

    items: {
      list: (query: ItemListQuery, signal?: AbortSignal) =>
        http.json(`/api/items${itemListParams(query)}`, ItemListResponse, { signal }),
      get: (id: string, signal?: AbortSignal) => http.json(itemPath(id), ItemDetail, { signal }),
      async save(input: CreateItemInput): Promise<SaveItemResult> {
        const { status, data } = await http.jsonWithStatus("/api/items", ItemSummary, {
          method: "POST",
          body: input,
        });
        return { item: data, created: status === 201 };
      },
      update: (id: string, input: UpdateItemInput) =>
        http.json(itemPath(id), ItemSummary, { method: "PATCH", body: input }),
      refetch: (id: string) =>
        http.json(`${itemPath(id)}/refetch`, ItemSummary, { method: "POST", body: {} }),
      delete: (id: string) => http.empty(itemPath(id), { method: "DELETE" }),
    },

    projects: {
      async list(signal?: AbortSignal) {
        return (await http.json("/api/projects", ProjectListResponse, { signal })).projects;
      },
      create: (input: CreateProjectInput) =>
        http.json("/api/projects", ProjectSummary, { method: "POST", body: input }),
      update: (id: string, input: UpdateProjectInput) =>
        http.json(projectPath(id), ProjectSummary, { method: "PATCH", body: input }),
      delete: (id: string) => http.empty(projectPath(id), { method: "DELETE" }),
    },

    tags: {
      async list(signal?: AbortSignal) {
        return (await http.json("/api/tags", TagListResponse, { signal })).tags;
      },
      update: (id: string, input: UpdateTagInput) =>
        http.json(tagPath(id), TagSummary, { method: "PATCH", body: input }),
      delete: (id: string) => http.empty(tagPath(id), { method: "DELETE" }),
    },

    smartViews: {
      async list(signal?: AbortSignal) {
        return (await http.json("/api/smart-views", SmartViewListResponse, { signal })).smartViews;
      },
      counts: (signal?: AbortSignal) =>
        http.json("/api/smart-views/counts", SmartViewCounts, { signal }),
      get: (id: string, signal?: AbortSignal) =>
        http.json(smartViewPath(id), SmartView, { signal }),
      create: (input: CreateSmartView) =>
        http.json("/api/smart-views", SmartView, { method: "POST", body: input }),
      update: (id: string, input: UpdateSmartView) =>
        http.json(smartViewPath(id), SmartView, { method: "PATCH", body: input }),
      delete: (id: string) => http.empty(smartViewPath(id), { method: "DELETE" }),
      async reorder(ids: string[]) {
        const body = { ids };
        return (
          await http.json("/api/smart-views/order", SmartViewListResponse, { method: "PUT", body })
        ).smartViews;
      },
    },

    apiKeys: {
      async list(signal?: AbortSignal) {
        return (await http.json("/api/api-keys", ApiKeyListResponse, { signal })).apiKeys;
      },
      create: (input: CreateApiKeyInput) =>
        http.json("/api/api-keys", CreatedApiKey, { method: "POST", body: input }),
      revoke: (id: string) => http.empty(apiKeyPath(id), { method: "DELETE" }),
    },
  };
}
