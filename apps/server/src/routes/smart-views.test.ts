import {
  ItemListResponse,
  ItemSummary,
  SmartView,
  SmartViewCounts,
  SmartViewListResponse,
  TagListResponse,
} from "@hako/schemas";
import { describe, expect, it } from "vitest";
import {
  apiClient,
  authRequest,
  createTestApiKey,
  createTestContainer,
  ownerCredentials,
  signUpOwner,
} from "../testing/index.js";

const defaultNames = [
  "Unread articles",
  "Videos to watch",
  "Untagged",
  "Added by agents",
  "Failed to fetch",
];

async function setUp() {
  const { app } = createTestContainer();
  const { cookie } = await signUpOwner(app);
  return { app, cookie, api: apiClient(app, cookie) };
}

async function list(api: ReturnType<typeof apiClient>) {
  return SmartViewListResponse.parse(await (await api.get("/api/smart-views")).json()).smartViews;
}

describe("default smart views", () => {
  it("are created with the first account", async () => {
    const { api } = await setUp();
    expect((await list(api)).map((v) => v.name)).toEqual(defaultNames);
  });

  it("are not recreated after deleting one, nor by a second sign-up", async () => {
    const { app, api } = await setUp();
    const [first] = await list(api);
    await api.delete(`/api/smart-views/${first?.id}`);

    const second = await app.request(
      authRequest("/api/auth/sign-up/email", {
        ...ownerCredentials,
        email: "other@example.com",
        name: "other",
      }),
    );

    expect(second.ok).toBe(false);
    expect(await list(api)).toHaveLength(4);
  });
});

describe("/api/smart-views", () => {
  it("creates, reads, updates and deletes a view", async () => {
    const { api } = await setUp();
    const res = await api.post("/api/smart-views", {
      name: "Rust or Go",
      query: "Tag:Rust,go  -status:archived",
      icon: "tag",
      color: "teal",
    });
    expect(res.status).toBe(201);
    const view = SmartView.parse(await res.json());
    expect(view).toMatchObject({
      query: "tag:rust,go -status:archived",
      layout: "list",
      position: 5,
      brokenRefs: [
        { key: "tag", value: "rust" },
        { key: "tag", value: "go" },
      ],
    });

    const patched = await api.patch(`/api/smart-views/${view.id}`, {
      layout: "board",
      groupBy: "project",
    });
    expect(await patched.json()).toMatchObject({ layout: "board", groupBy: "project" });
    expect(await (await api.get(`/api/smart-views/${view.id}`)).json()).toMatchObject({
      layout: "board",
    });

    expect((await api.delete(`/api/smart-views/${view.id}`)).status).toBe(204);
    expect((await api.get(`/api/smart-views/${view.id}`)).status).toBe(404);
  });

  it.each([
    [{ name: "x", query: "  " }, 400, "smart_view_empty_query"],
    [{ name: "x", query: "tag:a", sort: "relevance" }, 400, "smart_view_invalid_sort"],
    [{ name: "x", query: "tag:a", icon: "unicorn" }, 400, "invalid_input"],
    [{ name: "Untagged", query: "tag:a" }, 409, "smart_view_exists"],
  ])("rejects %j", async (body, status, code) => {
    const { api } = await setUp();
    const res = await api.post("/api/smart-views", body);
    expect(res.status).toBe(status);
    expect(await res.json()).toMatchObject({ error: { code } });
  });

  it("reorders with the full set of ids and rejects a partial one", async () => {
    const { api } = await setUp();
    const ids = (await list(api)).map((v) => v.id);
    const reversed = [...ids].reverse();

    const ok = await api.put("/api/smart-views/order", { ids: reversed });
    const partial = await api.put("/api/smart-views/order", { ids: reversed.slice(1) });

    expect(ok.status).toBe(200);
    expect((await list(api)).map((v) => v.id)).toEqual(reversed);
    expect(partial.status).toBe(400);
    expect(await partial.json()).toMatchObject({ error: { code: "smart_view_invalid_order" } });
  });

  it("counts every view like the item list does", async () => {
    const { api } = await setUp();
    await api.post("/api/items", { url: "https://a.com", tags: ["rust"] });
    await api.post("/api/items", { url: "https://b.com" });
    const view = SmartView.parse(
      await (await api.post("/api/smart-views", { name: "Rust", query: "tag:rust" })).json(),
    );

    const counts = SmartViewCounts.parse(await (await api.get("/api/smart-views/counts")).json());
    const untagged = (await list(api)).find((v) => v.name === "Untagged");

    expect(counts[view.id]).toBe(1);
    expect(counts[untagged?.id ?? ""]).toBe(1);
    expect(Object.keys(counts)).toHaveLength(6);
  });

  it("keeps a view working after its tag is renamed", async () => {
    const { api } = await setUp();
    await api.post("/api/items", { url: "https://a.com", tags: ["go"] });
    const view = SmartView.parse(
      await (await api.post("/api/smart-views", { name: "Go", query: "tag:go" })).json(),
    );
    const tags = TagListResponse.parse(await (await api.get("/api/tags")).json());

    await api.patch(`/api/tags/${tags.tags[0]?.id}`, { name: "golang" });

    const after = SmartView.parse(await (await api.get(`/api/smart-views/${view.id}`)).json());
    const items = ItemListResponse.parse(
      await (await api.get(`/api/items?q=${encodeURIComponent(after.query)}`)).json(),
    );
    expect(after.query).toBe("tag:golang");
    expect(items.items).toHaveLength(1);
  });
});

describe("smart view access levels", () => {
  it("a read key can list and count but not create", async () => {
    const { app, cookie } = await setUp();
    const key = apiClient(app, (await createTestApiKey(app, cookie, "read")).key);
    expect((await key.get("/api/smart-views")).status).toBe(200);
    expect((await key.get("/api/smart-views/counts")).status).toBe(200);
    expect((await key.post("/api/smart-views", { name: "x", query: "tag:a" })).status).toBe(403);
  });

  it("an add key cannot create, reorder or delete", async () => {
    const { app, cookie, api } = await setUp();
    const key = apiClient(app, (await createTestApiKey(app, cookie, "add")).key);
    const ids = (await list(api)).map((v) => v.id);
    expect((await key.post("/api/smart-views", { name: "x", query: "tag:a" })).status).toBe(403);
    expect((await key.put("/api/smart-views/order", { ids })).status).toBe(403);
    expect((await key.delete(`/api/smart-views/${ids[0]}`)).status).toBe(403);
  });

  it("a reorganize key can do everything", async () => {
    const { app, cookie } = await setUp();
    const key = apiClient(app, (await createTestApiKey(app, cookie, "reorganize")).key);
    const created = await key.post("/api/smart-views", { name: "x", query: "tag:a" });
    const view = SmartView.parse(await created.json());
    expect(created.status).toBe(201);
    expect((await key.patch(`/api/smart-views/${view.id}`, { name: "y" })).status).toBe(200);
    const ids = SmartViewListResponse.parse(
      await (await key.get("/api/smart-views")).json(),
    ).smartViews.map((v) => v.id);
    expect((await key.put("/api/smart-views/order", { ids })).status).toBe(200);
    expect((await key.delete(`/api/smart-views/${view.id}`)).status).toBe(204);
  });

  it("anonymous callers get 401", async () => {
    const { app } = createTestContainer();
    expect((await app.request("http://localhost:3000/api/smart-views")).status).toBe(401);
  });
});

describe("GET /api/items sort and groupBy", () => {
  it("answers 400 for relevance without free text", async () => {
    const { api } = await setUp();
    const res = await api.get("/api/items?sort=relevance&q=tag:a");
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: { code: "invalid_sort" } });
  });

  it("returns groups on the first page and a group on each item", async () => {
    const { api } = await setUp();
    await api.post("/api/items", { url: "https://a.com" });
    const read = await api.post("/api/items", { url: "https://b.com" });
    const { id } = ItemSummary.parse(await read.json());
    await api.patch(`/api/items/${id}`, { status: "read" });

    const body = ItemListResponse.parse(
      await (await api.get("/api/items?groupBy=status&sort=title")).json(),
    );

    expect(body.groups).toEqual([
      { key: "inbox", label: "Inbox", count: 1 },
      { key: "read", label: "Read", count: 1 },
    ]);
    expect(body.items.map((i) => i.group)).toEqual([
      { key: "inbox", label: "Inbox" },
      { key: "read", label: "Read" },
    ]);
  });
});
