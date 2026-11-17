import { ItemListResponse, ItemSummary, ProjectSummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { apiClient, createTestApiKey, createTestContainer, signUpOwner } from "../testing/index.js";

async function setUp() {
  const { app, logs } = createTestContainer({ captureLogs: true });
  const { cookie } = await signUpOwner(app);
  return { app, logs, cookie, api: apiClient(app, cookie) };
}

async function saveItem(api: ReturnType<typeof apiClient>, body: unknown) {
  const res = await api.post("/api/items", body);
  return { status: res.status, item: ItemSummary.parse(await res.json()) };
}

describe("POST /api/items", () => {
  it("answers 201 for a new URL and 200 with the same item when saved again", async () => {
    const { api } = await setUp();

    const first = await saveItem(api, { url: "https://example.com/a?utm_source=x" });
    const second = await saveItem(api, { url: "https://example.com/a" });

    expect(first.status).toBe(201);
    expect(first.item).toMatchObject({ status: "inbox", title: "example.com/a?utm_source=x" });
    expect(second.status).toBe(200);
    expect(second.item.id).toBe(first.item.id);
  });

  it("logs the saved item", async () => {
    const { api, logs } = await setUp();

    const { item } = await saveItem(api, { url: "https://example.com" });

    expect(logs.find((l) => l.msg === "item saved")).toMatchObject({ itemId: item.id });
  });

  it.each([
    [{}, "invalid_input"],
    [{ url: "" }, "invalid_input"],
    [{ url: "ftp://example.com" }, "unsupported_url"],
    [{ url: "not a url" }, "invalid_url"],
  ])("rejects %j with 400 %s", async (body, code) => {
    const { api } = await setUp();

    const res = await api.post("/api/items", body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: { code } });
  });

  it("answers 404 for an unknown project", async () => {
    const { api } = await setUp();

    const res = await api.post("/api/items", { url: "https://a.com", projectId: "nope" });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ error: { code: "project_not_found" } });
  });
});

describe("GET /api/items", () => {
  it("filters by status, project and tag and pages with a cursor", async () => {
    const { api } = await setUp();
    const project = ProjectSummary.parse(
      await (await api.post("/api/projects", { name: "Work" })).json(),
    );
    const a = await saveItem(api, { url: "https://a.com", projectId: project.id, tags: ["x"] });
    const b = await saveItem(api, { url: "https://b.com" });
    await api.patch(`/api/items/${b.item.id}`, { status: "read" });

    const list = async (query: string) =>
      ItemListResponse.parse(await (await api.get(`/api/items${query}`)).json());

    expect((await list("?status=read")).items.map((i) => i.id)).toEqual([b.item.id]);
    expect((await list(`?project=${project.id}`)).items.map((i) => i.id)).toEqual([a.item.id]);
    expect((await list("?project=none")).items.map((i) => i.id)).toEqual([b.item.id]);
    expect((await list("?tag=x")).items.map((i) => i.id)).toEqual([a.item.id]);

    const page = await list("?limit=1");
    expect(page.items).toHaveLength(1);
    const next = await list(`?limit=1&cursor=${page.nextCursor}`);
    expect(next.items).toHaveLength(1);
    expect(next.nextCursor).toBeUndefined();
  });

  it("rejects an invalid limit", async () => {
    const { api } = await setUp();

    const res = await api.get("/api/items?limit=500");

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: { code: "invalid_query" } });
  });
});

describe("GET /api/items/:id", () => {
  it("answers 404 for an unknown item", async () => {
    const { api } = await setUp();

    const res = await api.get("/api/items/missing");

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ error: { code: "item_not_found" } });
  });
});

describe("PATCH /api/items/:id", () => {
  it("clears the project with projectId: null and leaves it when omitted", async () => {
    const { api } = await setUp();
    const project = ProjectSummary.parse(
      await (await api.post("/api/projects", { name: "Work" })).json(),
    );
    const { item } = await saveItem(api, { url: "https://a.com", projectId: project.id });

    const omitted = ItemSummary.parse(
      await (await api.patch(`/api/items/${item.id}`, { title: "A" })).json(),
    );
    expect(omitted).toMatchObject({ title: "A", project: { id: project.id, name: "Work" } });

    const cleared = ItemSummary.parse(
      await (await api.patch(`/api/items/${item.id}`, { projectId: null })).json(),
    );
    expect(cleared.project).toBeUndefined();
  });

  it("sets tags and status with their timestamps", async () => {
    const { api } = await setUp();
    const { item } = await saveItem(api, { url: "https://a.com" });

    const res = await api.patch(`/api/items/${item.id}`, {
      status: "archived",
      tags: ["Reading"],
    });

    expect(ItemSummary.parse(await res.json())).toMatchObject({
      status: "archived",
      tags: ["reading"],
      readAt: expect.any(String),
      archivedAt: expect.any(String),
    });
  });
});

describe("DELETE /api/items/:id", () => {
  it("answers 204 and the item is gone", async () => {
    const { api } = await setUp();
    const { item } = await saveItem(api, { url: "https://a.com" });

    expect((await api.delete(`/api/items/${item.id}`)).status).toBe(204);
    expect((await api.get(`/api/items/${item.id}`)).status).toBe(404);
  });
});

describe("item routes access levels", () => {
  it("a read key can list but not create", async () => {
    const { app, cookie } = await setUp();
    const { key } = await createTestApiKey(app, cookie, "read");
    const api = apiClient(app, key);

    expect((await api.get("/api/items")).status).toBe(200);
    const res = await api.post("/api/items", { url: "https://a.com" });
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ error: { code: "insufficient_level" } });
  });

  it("an add key can create with tags but not edit or delete", async () => {
    const { app, cookie } = await setUp();
    const { key } = await createTestApiKey(app, cookie, "add");
    const api = apiClient(app, key);

    const { status, item } = await saveItem(api, { url: "https://a.com", tags: ["new"] });
    expect(status).toBe(201);
    expect(item.source).toMatch(/^apiKey:/);

    expect((await api.patch(`/api/items/${item.id}`, { title: "x" })).status).toBe(403);
    expect((await api.delete(`/api/items/${item.id}`)).status).toBe(403);
  });

  it("a reorganize key can edit and delete", async () => {
    const { app, cookie, api: owner } = await setUp();
    const { item } = await saveItem(owner, { url: "https://a.com" });
    const { key } = await createTestApiKey(app, cookie, "reorganize");
    const api = apiClient(app, key);

    expect((await api.patch(`/api/items/${item.id}`, { title: "x" })).status).toBe(200);
    expect((await api.delete(`/api/items/${item.id}`)).status).toBe(204);
  });

  it("anonymous callers get 401", async () => {
    const { app } = await setUp();

    expect((await app.request("/api/items")).status).toBe(401);
  });
});
