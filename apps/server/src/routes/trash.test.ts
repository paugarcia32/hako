import {
  ApiKeySummary,
  AppSettings,
  ExpiringTrashResponse,
  ItemSummary,
  operationIdHeader,
  operationLabelHeader,
  RestoreResponse,
  SaveItemResponse,
  TrashedItemListResponse,
  TrashItemsResponse,
  TrashListResponse,
  UndoResponse,
} from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { apiClient, createTestApiKey, createTestContainer, signUpOwner } from "../testing/index.js";

async function setUp() {
  const { app, container } = createTestContainer();
  const { cookie } = await signUpOwner(app);
  const api = apiClient(app, cookie);
  const save = async (url: string, body: Record<string, unknown> = {}) =>
    ItemSummary.parse(await (await api.post("/api/items", { url, ...body })).json());
  return { app, container, cookie, api, save };
}

describe("POST /api/items/trash", () => {
  it("moves several items into one trash entry and reports the ignored ids", async () => {
    const { api, save } = await setUp();
    const ids = [(await save("https://a.com")).id, (await save("https://b.com")).id];

    const res = await api.post("/api/items/trash", { ids: [...ids, "nope"] });

    const body = TrashItemsResponse.parse(await res.json());
    expect(body).toMatchObject({ trashed: ids, ignored: ["nope"] });
    const trash = TrashListResponse.parse(await (await api.get("/api/trash")).json());
    expect(trash).toMatchObject({
      itemCount: 2,
      deletions: [{ id: body.deletionId, itemCount: 2 }],
    });
    expect(trash.deletions[0]?.purgeAt).toBeDefined();
  });
});

describe("trash routes", () => {
  it("lists a deletion's items, restores one, then the rest", async () => {
    const { api, save } = await setUp();
    const [a, b] = [await save("https://a.com"), await save("https://b.com")];
    const { deletionId } = TrashItemsResponse.parse(
      await (await api.post("/api/items/trash", { ids: [a.id, b.id] })).json(),
    );

    const items = TrashedItemListResponse.parse(
      await (await api.get(`/api/trash/${deletionId}`)).json(),
    );
    expect(items.items.map((i) => [i.id, i.state])).toEqual([
      [b.id, "trashed"],
      [a.id, "trashed"],
    ]);

    const one = await api.post("/api/trash/restore", { itemIds: [a.id] });
    expect(RestoreResponse.parse(await one.json())).toEqual({ restored: 1 });
    await api.post("/api/trash/restore", { deletionIds: [deletionId] });

    const trash = TrashListResponse.parse(await (await api.get("/api/trash")).json());
    expect(trash).toEqual({ deletions: [], itemCount: 0 });
    expect((await api.get(`/api/items/${b.id}`)).status).toBe(200);
  });

  it("restores an item saved again with 200 and restoredFromTrash", async () => {
    const { api, save } = await setUp();
    const item = await save("https://a.com");
    await api.delete(`/api/items/${item.id}`);

    const res = await api.post("/api/items", { url: "https://a.com", tags: ["back"] });

    expect(res.status).toBe(200);
    expect(SaveItemResponse.parse(await res.json())).toMatchObject({
      id: item.id,
      tags: ["back"],
      restoredFromTrash: true,
    });
  });

  it("deletes forever and empties the trash", async () => {
    const { api, save } = await setUp();
    const [a, b] = [await save("https://a.com"), await save("https://b.com")];
    await api.delete(`/api/items/${a.id}`);
    await api.delete(`/api/items/${b.id}`);

    expect(await (await api.post("/api/trash/purge", { itemIds: [a.id] })).json()).toEqual({
      purged: 1,
    });
    expect(await (await api.post("/api/trash/empty", {})).json()).toEqual({ purged: 1 });
    expect((await api.get(`/api/trash/items/${a.id}`)).status).toBe(404);
  });

  it("counts the items a shorter retention would purge", async () => {
    const { api } = await setUp();

    const res = await api.get("/api/trash/expiring?retentionDays=7");

    expect(ExpiringTrashResponse.parse(await res.json())).toEqual({ itemCount: 0 });
    expect((await api.get("/api/trash/expiring?retentionDays=12")).status).toBe(400);
  });
});

describe("operations and undo", () => {
  it("answers every mutation with its operation and undoes it", async () => {
    const { api, save } = await setUp();
    const item = await save("https://a.com");

    const archive = await api.patch(`/api/items/${item.id}`, { status: "archived" });
    const operationId = archive.headers.get(operationIdHeader) ?? "";
    expect(operationId).not.toBe("");
    expect(decodeURIComponent(archive.headers.get(operationLabelHeader) ?? "")).toBe(
      "Archived “a.com”",
    );

    const undo = await api.post(`/api/operations/${operationId}/undo`, {});
    expect(undo.status).toBe(200);
    expect(UndoResponse.parse(await undo.json()).operationId).not.toBe(operationId);
    const after = ItemSummary.parse(await (await api.get(`/api/items/${item.id}`)).json());
    expect(after.status).toBe("inbox");

    const again = await api.post(`/api/operations/${operationId}/undo`, {});
    expect(again.status).toBe(409);
  });

  it("answers 409 undo_conflict when the item changed since", async () => {
    const { api, save } = await setUp();
    const item = await save("https://a.com");
    const rename = await api.patch(`/api/items/${item.id}`, { title: "First" });
    await api.patch(`/api/items/${item.id}`, { title: "Second" });

    const res = await api.post(`/api/operations/${rename.headers.get(operationIdHeader)}/undo`, {});

    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ error: { code: "undo_conflict" } });
  });

  it("sends no operation header when nothing changed", async () => {
    const { api, save } = await setUp();
    const item = await save("https://a.com");

    const res = await api.patch(`/api/items/${item.id}`, { status: "inbox" });

    expect(res.headers.get(operationIdHeader)).toBeNull();
  });
});

describe("settings", () => {
  it("reads and changes the trash retention", async () => {
    const { api } = await setUp();

    expect(AppSettings.parse(await (await api.get("/api/settings")).json())).toEqual({
      trashRetentionDays: 30,
      feedRefreshMinutes: 60,
      archiveFallback: false,
      agentSessionGapMinutes: 30,
      defaultLayout: "list",
    });
    const res = await api.patch("/api/settings", { trashRetentionDays: null });
    expect(AppSettings.parse(await res.json())).toEqual({
      trashRetentionDays: null,
      feedRefreshMinutes: 60,
      archiveFallback: false,
      agentSessionGapMinutes: 30,
      defaultLayout: "list",
    });
    const archive = await api.patch("/api/settings", { archiveFallback: true });
    expect(AppSettings.parse(await archive.json()).archiveFallback).toBe(true);
    const feeds = await api.patch("/api/settings", { feedRefreshMinutes: 180 });
    expect(AppSettings.parse(await feeds.json()).feedRefreshMinutes).toBe(180);
    const layout = await api.patch("/api/settings", { defaultLayout: "board" });
    expect(AppSettings.parse(await layout.json()).defaultLayout).toBe("board");
    expect((await api.patch("/api/settings", { defaultLayout: "grid" })).status).toBe(400);
    expect((await api.patch("/api/settings", { feedRefreshMinutes: 45 })).status).toBe(400);
    expect((await api.patch("/api/settings", { trashRetentionDays: 12 })).status).toBe(400);
  });
});

describe("trash permissions", () => {
  it("lets the web session turn Can delete on for a key", async () => {
    const { app, cookie, api, save } = await setUp();
    const created = await createTestApiKey(app, cookie, "reorganize");
    const key = apiClient(app, created.key);
    const item = await save("https://a.com");
    expect(created.canDelete).toBe(false);
    expect((await key.delete(`/api/items/${item.id}`)).status).toBe(403);

    const res = await api.patch(`/api/api-keys/${created.id}`, { canDelete: true });

    expect(ApiKeySummary.parse(await res.json())).toMatchObject({
      canDelete: true,
      level: "reorganize",
    });
    expect((await key.delete(`/api/items/${item.id}`)).status).toBe(200);
    expect((await key.patch(`/api/api-keys/${created.id}`, { canDelete: false })).status).toBe(403);
  });

  it("keeps purge, empty, undo, settings changes and trash reads for the web session", async () => {
    const { app, cookie, api, save } = await setUp();
    const item = await save("https://a.com");
    const del = await api.delete(`/api/items/${item.id}`);
    const operationId = del.headers.get(operationIdHeader);
    const key = apiClient(app, (await createTestApiKey(app, cookie, "reorganize", true)).key);

    const refused = [
      await key.post("/api/trash/purge", { itemIds: [item.id] }),
      await key.post("/api/trash/empty", {}),
      await key.post(`/api/operations/${operationId}/undo`, {}),
      await key.patch("/api/settings", { trashRetentionDays: 7 }),
      await key.get("/api/trash"),
      await key.get(`/api/trash/items/${item.id}`),
      await key.get("/api/trash/expiring?retentionDays=7"),
    ];

    expect(refused.map((r) => r.status)).toEqual([403, 403, 403, 403, 403, 403, 403]);
    expect((await key.get("/api/settings")).status).toBe(200);
  });

  it("lets a reorganize key restore and an add key restore by saving again", async () => {
    const { app, cookie, api, save } = await setUp();
    const [a, b] = [await save("https://a.com"), await save("https://b.com")];
    await api.post("/api/items/trash", { ids: [a.id, b.id] });
    const organizer = apiClient(app, (await createTestApiKey(app, cookie, "reorganize")).key);
    const adder = apiClient(app, (await createTestApiKey(app, cookie, "add")).key);

    expect((await adder.post("/api/trash/restore", { itemIds: [a.id] })).status).toBe(403);
    expect((await organizer.post("/api/trash/restore", { itemIds: [a.id] })).status).toBe(200);
    expect((await adder.post("/api/items", { url: "https://b.com" })).status).toBe(200);
    expect((await api.get(`/api/items/${b.id}`)).status).toBe(200);
  });
});
