import {
  type AcceptInviteInput,
  AdminUser,
  AdminUserListResponse,
  AgentFeedPage,
  type AgentFeedQuery,
  AgentListResponse,
  AgentOperationPage,
  ApiKeyListResponse,
  ApiKeySummary,
  AppSettings,
  AuthorizationUrlResponse,
  type ChangeEmailInput,
  type ChangePasswordInput,
  type CreateApiKeyInput,
  CreatedApiKey,
  CreatedInvite,
  type CreateFeed,
  type CreateInviteInput,
  type CreateItemInput,
  type CreateProjectInput,
  type CreateSmartView,
  type CreateTagInput,
  type CreateUserInput,
  DeleteItemResponse,
  DeleteProjectResult,
  DiscoverFeedResponse,
  type EditableField,
  EntryUpdateResponse,
  ExpiringTrashResponse,
  ExportListResponse,
  type ExportRequest,
  ExportSummary,
  Feed,
  type FeedEntryListQuery,
  FeedEntryListResponse,
  FeedListResponse,
  HealthResponse,
  type ImageSize,
  ImportDetail,
  ImportEntryPage,
  type ImportEntryQuery,
  ImportListResponse,
  type ImportOptions,
  ImportSummary,
  ImportTrashResult,
  InviteCheckResponse,
  InviteListResponse,
  ItemDetail,
  type ItemListQuery,
  ItemListResponse,
  ItemNotesResponse,
  ItemStatusCounts,
  ItemSummary,
  Job,
  type JobListQuery,
  JobListResponse,
  JobsSummary,
  MeResponse,
  MergePreview,
  type MergeTagsInput,
  Note,
  OperationDetail,
  OpmlImportResult,
  type OrganizeItemsInput,
  OrganizeItemsResponse,
  oidcProviderId,
  type ProjectDeleteMode,
  ProjectDetail,
  ProjectListResponse,
  ProjectSummary,
  type PurgeRequest,
  PurgeResponse,
  RefetchItemsResponse,
  type RelatedItemsQuery,
  RelatedItemsResponse,
  type ResetUserPasswordInput,
  type RestoreRequest,
  RestoreResponse,
  RetryFailedResponse,
  SavedEntry,
  SaveEntriesResponse,
  SaveItemResponse,
  SessionListResponse,
  SessionResponse,
  SessionUndoResponse,
  type SetupInput,
  SetupStatusResponse,
  type SignInInput,
  SignInMethodsResponse,
  SmartView,
  SmartViewCounts,
  SmartViewListResponse,
  TagDuplicatesResponse,
  type TagListQuery,
  TagListResponse,
  TagSummary,
  TrashedItemDetail,
  TrashedItemListResponse,
  TrashItemsResponse,
  TrashListResponse,
  UndoResponse,
  type UpdateApiKeyInput,
  type UpdateAppSettings,
  type UpdateFeed,
  type UpdateItemInput,
  type UpdateProjectInput,
  type UpdateSmartView,
  type UpdateTagInput,
  type UpdateUserInput,
} from "@hako/schemas";
import { z } from "zod";
import { createTransport } from "./create-transport.js";
import { itemListParams } from "./item-list-params.js";
import { joinUrl } from "./join-url.js";
import type { HakoClientOptions } from "./models/hako-client-options.js";
import type { MutationOptions } from "./models/mutation-options.js";
import type { SaveItemResult } from "./models/save-item-result.js";
import type { UploadOptions } from "./models/upload-options.js";

const Ignored = z.unknown();
const resource = (base: string) => (id: string) => `${base}/${encodeURIComponent(id)}`;
const itemPath = resource("/api/items");
const projectPath = resource("/api/projects");
const tagPath = resource("/api/tags");
const apiKeyPath = resource("/api/api-keys");
const adminUserPath = resource("/api/admin/users");
const adminInvitePath = resource("/api/admin/invites");
const invitePath = resource("/api/invites");
const smartViewPath = resource("/api/smart-views");
const trashPath = resource("/api/trash");
const trashItemPath = resource("/api/trash/items");
const operationPath = resource("/api/operations");
const agentPath = resource("/api/agents");
const feedPath = resource("/api/feeds");
const feedEntryPath = resource("/api/feed-entries");
const jobPath = resource("/api/jobs");
const importPath = resource("/api/imports");
const exportPath = resource("/api/exports");
const sessionPath = resource("/api/account/sessions");
const Enqueued = z.object({ enqueued: z.number() });
const cursorQuery = (cursor?: string) => (cursor ? `?cursor=${encodeURIComponent(cursor)}` : "");

export function createHakoClient(options: HakoClientOptions) {
  const http = createTransport(options);

  return {
    assetUrl: (assetId: string, size: ImageSize) =>
      joinUrl(options.baseUrl, `/api/assets/${encodeURIComponent(assetId)}/${size}`),

    health: (signal?: AbortSignal) => http.json("/api/health", HealthResponse, { signal }),

    files: {
      upload(
        file: Blob,
        options: { name?: string; projectId?: string; tags?: string[]; note?: string } = {},
        { onProgress, ...mutation }: UploadOptions = {},
      ) {
        const form = new FormData();
        form.set("file", file, options.name ?? (file instanceof File ? file.name : "file"));
        if (options.projectId) form.set("projectId", options.projectId);
        for (const tag of options.tags ?? []) form.append("tags", tag);
        if (options.note) form.set("note", options.note);
        return http.json("/api/files", ItemDetail, {
          method: "POST",
          form,
          ...mutation,
          ...(onProgress && { onUploadProgress: onProgress }),
        });
      },
    },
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
      // A failure adds `?error=<code>` to `errorReturnTo`.
      async oidcSignInUrl(returnTo: string, errorReturnTo: string): Promise<string> {
        const body = {
          provider: oidcProviderId,
          callbackURL: returnTo,
          errorCallbackURL: errorReturnTo,
          disableRedirect: true,
        };
        const { url } = await http.json("/api/auth/sign-in/social", AuthorizationUrlResponse, {
          method: "POST",
          body,
        });
        return url;
      },
      async signOut(): Promise<void> {
        await http.json("/api/auth/sign-out", Ignored, { method: "POST", body: {} });
      },
    },

    items: {
      list: (query: ItemListQuery, signal?: AbortSignal) =>
        http.json(`/api/items${itemListParams(query)}`, ItemListResponse, { signal }),
      statusCounts: (signal?: AbortSignal) =>
        http.json("/api/items/counts", ItemStatusCounts, { signal }),
      get: (id: string, signal?: AbortSignal) => http.json(itemPath(id), ItemDetail, { signal }),
      related: (id: string, query: RelatedItemsQuery = {}, signal?: AbortSignal) =>
        http.json(`${itemPath(id)}/related${itemListParams(query)}`, RelatedItemsResponse, {
          signal,
        }),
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
      setContent: (id: string, markdown: string, mutation?: MutationOptions) =>
        http.json(`${itemPath(id)}/content`, ItemDetail, {
          method: "PUT",
          body: { markdown },
          ...mutation,
        }),
      resetFields: (id: string, fields: EditableField[], mutation?: MutationOptions) =>
        http.json(`${itemPath(id)}/reset`, ItemDetail, {
          method: "POST",
          body: { fields },
          ...mutation,
        }),
      refetchMany: (ids: string[], mutation?: MutationOptions) =>
        http.json("/api/items/refetch", RefetchItemsResponse, {
          method: "POST",
          body: { ids },
          ...mutation,
        }),
      organizeMany: (input: OrganizeItemsInput, mutation?: MutationOptions) =>
        http.json("/api/items/organize", OrganizeItemsResponse, {
          method: "POST",
          body: input,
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
      setImage(id: string, image: Blob | { url: string }, mutation?: MutationOptions) {
        if (!(image instanceof Blob)) {
          return http.json(`${itemPath(id)}/image`, ItemDetail, {
            method: "PUT",
            body: image,
            ...mutation,
          });
        }
        const form = new FormData();
        form.set("file", image);
        return http.json(`${itemPath(id)}/image`, ItemDetail, { method: "PUT", form, ...mutation });
      },
      fileUrl: (id: string) => joinUrl(options.baseUrl, `${itemPath(id)}/file`),
      fileText: (id: string, signal?: AbortSignal) => http.text(`${itemPath(id)}/file`, { signal }),
      removeImage: (id: string, mutation?: MutationOptions) =>
        http.json(`${itemPath(id)}/image`, ItemDetail, { method: "DELETE", ...mutation }),
      notes: {
        list: (itemId: string, signal?: AbortSignal) =>
          http.json(`${itemPath(itemId)}/notes`, ItemNotesResponse, { signal }),
        setMine: (itemId: string, bodyMd: string, mutation?: MutationOptions) =>
          http.json(`${itemPath(itemId)}/note`, ItemNotesResponse, {
            method: "PUT",
            body: { bodyMd },
            ...mutation,
          }),
        add: (itemId: string, bodyMd: string, mutation?: MutationOptions) =>
          http.json(`${itemPath(itemId)}/notes`, Note, {
            method: "POST",
            body: { bodyMd },
            ...mutation,
          }),
        delete: (itemId: string, noteId: string, mutation?: MutationOptions) =>
          http.json(`${itemPath(itemId)}/notes/${encodeURIComponent(noteId)}`, ItemNotesResponse, {
            method: "DELETE",
            ...mutation,
          }),
      },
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

    agents: {
      list: (signal?: AbortSignal) => http.json("/api/agents", AgentListResponse, { signal }),
      activity(query: Partial<AgentFeedQuery> = {}, signal?: AbortSignal) {
        const params = new URLSearchParams();
        if (query.agent) params.set("agent", query.agent);
        if (query.since) params.set("since", query.since);
        if (query.cursor) params.set("cursor", query.cursor);
        const search = params.toString();
        return http.json(`/api/agents/activity${search ? `?${search}` : ""}`, AgentFeedPage, {
          signal,
        });
      },
      operations: (keyId: string, cursor?: string, signal?: AbortSignal) =>
        http.json(`${agentPath(keyId)}/operations${cursorQuery(cursor)}`, AgentOperationPage, {
          signal,
        }),
      undoSession: (keyId: string, sessionId: string) =>
        http.json(
          `${agentPath(keyId)}/sessions/${encodeURIComponent(sessionId)}/undo`,
          SessionUndoResponse,
          { method: "POST", body: {} },
        ),
    },

    operations: {
      get: (id: string, signal?: AbortSignal) =>
        http.json(operationPath(id), OperationDetail, { signal }),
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
      async list(query?: Partial<TagListQuery>, signal?: AbortSignal) {
        const params = new URLSearchParams();
        if (query?.filter) params.set("filter", query.filter);
        if (query?.sort) params.set("sort", query.sort);
        const search = params.size > 0 ? `?${params}` : "";
        return (await http.json(`/api/tags${search}`, TagListResponse, { signal })).tags;
      },
      async duplicates(signal?: AbortSignal) {
        return (await http.json("/api/tags/duplicates", TagDuplicatesResponse, { signal }))
          .duplicates;
      },
      async similar(name: string, signal?: AbortSignal) {
        const path = `/api/tags/similar?name=${encodeURIComponent(name)}`;
        return (await http.json(path, TagListResponse, { signal })).tags;
      },
      create: (input: CreateTagInput, mutation?: MutationOptions) =>
        http.json("/api/tags", TagSummary, { method: "POST", body: input, ...mutation }),
      update: (id: string, input: UpdateTagInput, mutation?: MutationOptions) =>
        http.json(tagPath(id), TagSummary, { method: "PATCH", body: input, ...mutation }),
      previewMerge: (input: MergeTagsInput, signal?: AbortSignal) =>
        http.json("/api/tags/merge/preview", MergePreview, { method: "POST", body: input, signal }),
      merge: (input: MergeTagsInput, mutation?: MutationOptions) =>
        http.json("/api/tags/merge", TagSummary, { method: "POST", body: input, ...mutation }),
      delete: (ids: string[], mutation?: MutationOptions) =>
        http.empty("/api/tags/delete", { method: "POST", body: { ids }, ...mutation }),
      async accept(ids: string[], mutation?: MutationOptions) {
        const body = { ids };
        return (
          await http.json("/api/tags/accept", TagListResponse, {
            method: "POST",
            body,
            ...mutation,
          })
        ).tags;
      },
      reject: (ids: string[], mutation?: MutationOptions) =>
        http.empty("/api/tags/reject", { method: "POST", body: { ids }, ...mutation }),
      dismissDuplicate: (tagIds: [string, string], mutation?: MutationOptions) =>
        http.empty("/api/tags/duplicates/dismiss", {
          method: "POST",
          body: { tagIds },
          ...mutation,
        }),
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

    feeds: {
      list: (signal?: AbortSignal) => http.json("/api/feeds", FeedListResponse, { signal }),
      get: (id: string, signal?: AbortSignal) => http.json(feedPath(id), Feed, { signal }),
      async discover(url: string, signal?: AbortSignal) {
        const body = { url };
        return (
          await http.json("/api/feeds/discover", DiscoverFeedResponse, {
            method: "POST",
            body,
            signal,
          })
        ).feeds;
      },
      subscribe: (input: CreateFeed, mutation?: MutationOptions) =>
        http.json("/api/feeds", Feed, { method: "POST", body: input, ...mutation }),
      update: (id: string, input: UpdateFeed, mutation?: MutationOptions) =>
        http.json(feedPath(id), Feed, { method: "PATCH", body: input, ...mutation }),
      unsubscribe: (id: string) => http.empty(feedPath(id), { method: "DELETE" }),
      refresh: (id: string) =>
        http.json(`${feedPath(id)}/refresh`, Enqueued, { method: "POST", body: {} }),
      refreshAll: () => http.json("/api/feeds/refresh", Enqueued, { method: "POST", body: {} }),
      exportOpml: () => http.text("/api/feeds/opml"),
      importOpml(file: Blob, name = "feeds.opml", mutation?: MutationOptions) {
        const form = new FormData();
        form.set("file", file, name);
        return http.json("/api/feeds/opml", OpmlImportResult, {
          method: "POST",
          form,
          ...mutation,
        });
      },
    },

    jobs: {
      summary: (signal?: AbortSignal) => http.json("/api/jobs/summary", JobsSummary, { signal }),
      list(query: Partial<JobListQuery>, signal?: AbortSignal) {
        const params = new URLSearchParams();
        if (query.status) params.set("status", query.status);
        if (query.type) params.set("type", query.type);
        if (query.itemId) params.set("itemId", query.itemId);
        if (query.batchId) params.set("batchId", query.batchId);
        if (query.cursor) params.set("cursor", query.cursor);
        if (query.limit) params.set("limit", String(query.limit));
        const search = params.size > 0 ? `?${params}` : "";
        return http.json(`/api/jobs${search}`, JobListResponse, { signal });
      },
      get: (id: string, signal?: AbortSignal) => http.json(jobPath(id), Job, { signal }),
      retry: (id: string, mutation?: MutationOptions) =>
        http.json(`${jobPath(id)}/retry`, Job, { method: "POST", body: {}, ...mutation }),
      retryFailed: (type?: string, mutation?: MutationOptions) =>
        http.json("/api/jobs/retry-failed", RetryFailedResponse, {
          method: "POST",
          body: type ? { type } : {},
          ...mutation,
        }),
      cancel: (id: string, mutation?: MutationOptions) =>
        http.json(`${jobPath(id)}/cancel`, Job, { method: "POST", body: {}, ...mutation }),
      dismiss: (id: string, mutation?: MutationOptions) =>
        http.json(`${jobPath(id)}/dismiss`, Job, { method: "POST", body: {}, ...mutation }),
    },

    imports: {
      upload(file: Blob, name?: string, mutation?: MutationOptions) {
        const form = new FormData();
        form.set("file", file, name ?? (file instanceof File ? file.name : "bookmarks.html"));
        return http.json("/api/imports", ImportSummary, { method: "POST", form, ...mutation });
      },
      list: (signal?: AbortSignal) => http.json("/api/imports", ImportListResponse, { signal }),
      get: (id: string, signal?: AbortSignal) =>
        http.json(importPath(id), ImportDetail, { signal }),
      entries(id: string, query: Partial<ImportEntryQuery> = {}, signal?: AbortSignal) {
        const params = new URLSearchParams();
        if (query.outcome) params.set("outcome", query.outcome);
        if (query.cursor) params.set("cursor", query.cursor);
        if (query.limit) params.set("limit", String(query.limit));
        const search = params.size > 0 ? `?${params}` : "";
        return http.json(`${importPath(id)}/entries${search}`, ImportEntryPage, { signal });
      },
      start: (id: string, options: Partial<ImportOptions> = {}, mutation?: MutationOptions) =>
        http.json(`${importPath(id)}/start`, ImportSummary, {
          method: "POST",
          body: options,
          ...mutation,
        }),
      cancel: (id: string, mutation?: MutationOptions) =>
        http.json(`${importPath(id)}/cancel`, ImportSummary, {
          method: "POST",
          body: {},
          ...mutation,
        }),
      retryFailed: (id: string, mutation?: MutationOptions) =>
        http.json(`${importPath(id)}/retry-failed`, RetryFailedResponse, {
          method: "POST",
          body: {},
          ...mutation,
        }),
      trashItems: (id: string, mutation?: MutationOptions) =>
        http.json(`${importPath(id)}/trash-items`, ImportTrashResult, {
          method: "POST",
          body: {},
          ...mutation,
        }),
    },

    exports: {
      create: (
        request: Partial<ExportRequest> & Pick<ExportRequest, "format">,
        mutation?: MutationOptions,
      ) => http.json("/api/exports", ExportSummary, { method: "POST", body: request, ...mutation }),
      list: (signal?: AbortSignal) => http.json("/api/exports", ExportListResponse, { signal }),
      get: (id: string, signal?: AbortSignal) =>
        http.json(exportPath(id), ExportSummary, { signal }),
      cancel: (id: string, mutation?: MutationOptions) =>
        http.json(`${exportPath(id)}/cancel`, ExportSummary, {
          method: "POST",
          body: {},
          ...mutation,
        }),
      fileUrl: (id: string) => joinUrl(options.baseUrl, `${exportPath(id)}/file`),
    },

    feedEntries: {
      list(query: Partial<FeedEntryListQuery>, signal?: AbortSignal) {
        const params = new URLSearchParams();
        if (query.feedId) params.set("feedId", query.feedId);
        if (query.view) params.set("view", query.view);
        if (query.cursor) params.set("cursor", query.cursor);
        if (query.limit) params.set("limit", String(query.limit));
        const search = params.size > 0 ? `?${params}` : "";
        return http.json(`/api/feed-entries${search}`, FeedEntryListResponse, { signal });
      },
      markRead: (ids: string[], read: boolean, mutation?: MutationOptions) =>
        http.json("/api/feed-entries/read", EntryUpdateResponse, {
          method: "POST",
          body: { ids, read },
          ...mutation,
        }),
      markAllRead: (before: string, feedId?: string, mutation?: MutationOptions) =>
        http.json("/api/feed-entries/read-all", EntryUpdateResponse, {
          method: "POST",
          body: feedId ? { before, feedId } : { before },
          ...mutation,
        }),
      dismiss: (ids: string[], mutation?: MutationOptions) =>
        http.json("/api/feed-entries/dismiss", EntryUpdateResponse, {
          method: "POST",
          body: { ids },
          ...mutation,
        }),
      undismiss: (ids: string[], mutation?: MutationOptions) =>
        http.json("/api/feed-entries/undismiss", EntryUpdateResponse, {
          method: "POST",
          body: { ids },
          ...mutation,
        }),
      save: (id: string, projectId?: string, mutation?: MutationOptions) =>
        http.json(`${feedEntryPath(id)}/save`, SavedEntry, {
          method: "POST",
          body: projectId ? { projectId } : {},
          ...mutation,
        }),
      saveMany: (ids: string[], projectId?: string, mutation?: MutationOptions) =>
        http.json("/api/feed-entries/save", SaveEntriesResponse, {
          method: "POST",
          body: projectId ? { ids, projectId } : { ids },
          ...mutation,
        }),
    },

    account: {
      async changePassword(input: ChangePasswordInput): Promise<void> {
        await http.json("/api/auth/change-password", Ignored, { method: "POST", body: input });
      },
      async changeEmail(input: ChangeEmailInput): Promise<void> {
        await http.json("/api/auth/change-email", Ignored, { method: "POST", body: input });
      },
      signInMethods: (signal?: AbortSignal) =>
        http.json("/api/account/sign-in-methods", SignInMethodsResponse, { signal }),
      // A failure adds `?error=<code>` to `returnTo`.
      async oidcLinkUrl(currentPassword: string, returnTo: string): Promise<string> {
        const body = {
          provider: oidcProviderId,
          currentPassword,
          callbackURL: returnTo,
          errorCallbackURL: returnTo,
          disableRedirect: true,
        };
        const { url } = await http.json("/api/auth/link-social", AuthorizationUrlResponse, {
          method: "POST",
          body,
        });
        return url;
      },
      sessions: {
        async list(signal?: AbortSignal) {
          return (await http.json("/api/account/sessions", SessionListResponse, { signal }))
            .sessions;
        },
        revoke: (id: string) => http.empty(sessionPath(id), { method: "DELETE" }),
        revokeOthers: () =>
          http.empty("/api/account/sessions/revoke-others", { method: "POST", body: {} }),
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
    admin: {
      users: {
        async list(signal?: AbortSignal) {
          return (await http.json("/api/admin/users", AdminUserListResponse, { signal })).users;
        },
        create: (input: CreateUserInput) =>
          http.json("/api/admin/users", AdminUser, { method: "POST", body: input }),
        update: (id: string, input: UpdateUserInput) =>
          http.json(adminUserPath(id), AdminUser, { method: "PATCH", body: input }),
        resetPassword: (id: string, input: ResetUserPasswordInput) =>
          http.empty(`${adminUserPath(id)}/password`, { method: "POST", body: input }),
        delete: (id: string) => http.empty(adminUserPath(id), { method: "DELETE" }),
      },
      invites: {
        async list(signal?: AbortSignal) {
          return (await http.json("/api/admin/invites", InviteListResponse, { signal })).invites;
        },
        create: (input: CreateInviteInput) =>
          http.json("/api/admin/invites", CreatedInvite, { method: "POST", body: input }),
        revoke: (id: string) => http.empty(adminInvitePath(id), { method: "DELETE" }),
      },
    },
    invites: {
      check: (token: string, signal?: AbortSignal) =>
        http.json(invitePath(token), InviteCheckResponse, { signal }),
      accept: (token: string, input: AcceptInviteInput) =>
        http.empty(`${invitePath(token)}/accept`, { method: "POST", body: input }),
    },
  };
}
