import {
  ApiKeyListResponse,
  ApiKeySummary,
  AppSettings,
  type CreateApiKeyInput,
  CreatedApiKey,
  type CreateItemInput,
  type CreateProjectInput,
  type CreateSmartView,
  DeleteItemResponse,
  DeleteProjectResult,
  ExpiringTrashResponse,
  HealthResponse,
  ItemDetail,
  type ItemListQuery,
  ItemListResponse,
  ItemSummary,
  MeResponse,
  type ProjectDeleteMode,
  ProjectDetail,
  ProjectListResponse,
  ProjectSummary,
  type PurgeRequest,
  PurgeResponse,
  type RestoreRequest,
  RestoreResponse,
  SaveItemResponse,
  SessionResponse,
  type SetupInput,
  SetupStatusResponse,
  type SignInInput,
  SmartView,
  SmartViewCounts,
  SmartViewListResponse,
  TagListResponse,
  TagSummary,
  TrashedItemDetail,
  TrashedItemListResponse,
  TrashItemsResponse,
  TrashListResponse,
  UndoResponse,
  type UpdateApiKeyInput,
  type UpdateAppSettings,
  type UpdateItemInput,
  type UpdateProjectInput,
  type UpdateSmartView,
  type UpdateTagInput,
} from "@hako/schemas";
import { z } from "zod";
import { createTransport } from "./create-transport.js";
import { itemListParams } from "./item-list-params.js";
import type { HakoClientOptions } from "./models/hako-client-options.js";
import type { MutationOptions } from "./models/mutation-options.js";
import type { SaveItemResult } from "./models/save-item-result.js";

const Ignored = z.unknown();
const resource = (base: string) => (id: string) => `${base}/${encodeURIComponent(id)}`;
const itemPath = resource("/api/items");
const projectPath = resource("/api/projects");
const tagPath = resource("/api/tags");
const apiKeyPath = resource("/api/api-keys");
const smartViewPath = resource("/api/smart-views");
const trashPath = resource("/api/trash");
const trashItemPath = resource("/api/trash/items");
const operationPath = resource("/api/operations");
const cursorQuery = (cursor?: string) => (cursor ? `?cursor=${encodeURIComponent(cursor)}` : "");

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
      async save(input: CreateItemInput, mutation?: MutationOptions): Promise<SaveItemResult> {
        const { status, data } = await http.jsonWithStatus("/api/items", SaveItemResponse, {
          method: "POST",
          body: input,
          ...mutation,
        });
        const { restoredFromTrash = false, ...item } = data;
        return { item, created: status === 201, restoredFromTrash };
      },
      update: (id: string, input: UpdateItemInput, mutation?: MutationOptions) =>
        http.json(itemPath(id), ItemSummary, { method: "PATCH", body: input, ...mutation }),
      refetch: (id: string, mutation?: MutationOptions) =>
        http.json(`${itemPath(id)}/refetch`, ItemSummary, {
          method: "POST",
          body: {},
          ...mutation,
        }),
      delete: (id: string, mutation?: MutationOptions) =>
        http.json(itemPath(id), DeleteItemResponse, { method: "DELETE", ...mutation }),
      trash: (ids: string[], mutation?: MutationOptions) =>
        http.json("/api/items/trash", TrashItemsResponse, {
          method: "POST",
          body: { ids },
          ...mutation,
        }),
    },

    trash: {
      list: (cursor?: string, signal?: AbortSignal) =>
        http.json(`/api/trash${cursorQuery(cursor)}`, TrashListResponse, { signal }),
      items: (deletionId: string, cursor?: string, signal?: AbortSignal) =>
        http.json(`${trashPath(deletionId)}${cursorQuery(cursor)}`, TrashedItemListResponse, {
          signal,
        }),
      item: (id: string, signal?: AbortSignal) =>
        http.json(trashItemPath(id), TrashedItemDetail, { signal }),
      expiring: (retentionDays: number, signal?: AbortSignal) =>
        http.json(`/api/trash/expiring?retentionDays=${retentionDays}`, ExpiringTrashResponse, {
          signal,
        }),
      restore: (selection: RestoreRequest, mutation?: MutationOptions) =>
        http.json("/api/trash/restore", RestoreResponse, {
          method: "POST",
          body: selection,
          ...mutation,
        }),
      purge: (selection: PurgeRequest) =>
        http.json("/api/trash/purge", PurgeResponse, { method: "POST", body: selection }),
      empty: () => http.json("/api/trash/empty", PurgeResponse, { method: "POST", body: {} }),
    },

    operations: {
      undo: (id: string) =>
        http.json(`${operationPath(id)}/undo`, UndoResponse, { method: "POST", body: {} }),
    },

    settings: {
      get: (signal?: AbortSignal) => http.json("/api/settings", AppSettings, { signal }),
      update: (input: UpdateAppSettings) =>
        http.json("/api/settings", AppSettings, { method: "PATCH", body: input }),
    },

    projects: {
      async list(signal?: AbortSignal) {
        return (await http.json("/api/projects", ProjectListResponse, { signal })).projects;
      },
      create: (input: CreateProjectInput, mutation?: MutationOptions) =>
        http.json("/api/projects", ProjectSummary, { method: "POST", body: input, ...mutation }),
      update: (id: string, input: UpdateProjectInput, mutation?: MutationOptions) =>
        http.json(projectPath(id), ProjectSummary, { method: "PATCH", body: input, ...mutation }),
      get: (id: string, signal?: AbortSignal) =>
        http.json(projectPath(id), ProjectDetail, { signal }),
      delete: (id: string, items: ProjectDeleteMode, mutation?: MutationOptions) =>
        http.json(`${projectPath(id)}?items=${items}`, DeleteProjectResult, {
          method: "DELETE",
          ...mutation,
        }),
      async reorder(ids: string[], mutation?: MutationOptions) {
        return (
          await http.json("/api/projects/order", ProjectListResponse, {
            method: "PUT",
            body: { ids },
            ...mutation,
          })
        ).projects;
      },
    },

    tags: {
      async list(signal?: AbortSignal) {
        return (await http.json("/api/tags", TagListResponse, { signal })).tags;
      },
      update: (id: string, input: UpdateTagInput, mutation?: MutationOptions) =>
        http.json(tagPath(id), TagSummary, { method: "PATCH", body: input, ...mutation }),
      delete: (id: string, mutation?: MutationOptions) =>
        http.empty(tagPath(id), { method: "DELETE", ...mutation }),
    },

    smartViews: {
      async list(signal?: AbortSignal) {
        return (await http.json("/api/smart-views", SmartViewListResponse, { signal })).smartViews;
      },
      counts: (signal?: AbortSignal) =>
        http.json("/api/smart-views/counts", SmartViewCounts, { signal }),
      get: (id: string, signal?: AbortSignal) =>
        http.json(smartViewPath(id), SmartView, { signal }),
      create: (input: CreateSmartView, mutation?: MutationOptions) =>
        http.json("/api/smart-views", SmartView, { method: "POST", body: input, ...mutation }),
      update: (id: string, input: UpdateSmartView, mutation?: MutationOptions) =>
        http.json(smartViewPath(id), SmartView, { method: "PATCH", body: input, ...mutation }),
      delete: (id: string, mutation?: MutationOptions) =>
        http.empty(smartViewPath(id), { method: "DELETE", ...mutation }),
      async reorder(ids: string[], mutation?: MutationOptions) {
        const body = { ids };
        return (
          await http.json("/api/smart-views/order", SmartViewListResponse, {
            method: "PUT",
            body,
            ...mutation,
          })
        ).smartViews;
      },
    },

    apiKeys: {
      async list(signal?: AbortSignal) {
        return (await http.json("/api/api-keys", ApiKeyListResponse, { signal })).apiKeys;
      },
      create: (input: CreateApiKeyInput) =>
        http.json("/api/api-keys", CreatedApiKey, { method: "POST", body: input }),
      update: (id: string, input: UpdateApiKeyInput) =>
        http.json(apiKeyPath(id), ApiKeySummary, { method: "PATCH", body: input }),
      revoke: (id: string) => http.empty(apiKeyPath(id), { method: "DELETE" }),
    },
  };
}
