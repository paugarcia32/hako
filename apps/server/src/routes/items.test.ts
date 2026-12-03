import { createStore } from "@hako/db";
import type { FetchPage } from "@hako/extractors";
import {
  DeleteItemResponse,
  ItemDetail,
  ItemExistsDetails,
  ItemListResponse,
  ItemStatusCounts,
  ItemSummary,
  OrganizeItemsResponse,
  ProjectSummary,
  RefetchItemsResponse,
  RelatedItemsResponse,
} from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { apiClient, createTestApiKey, createTestContainer, signUpOwner } from "../testing/index.js";

const articleHtml = `<html lang="en"><head><title>A long read</title>
<meta name="description" content="Worth it"></head><body><article><h1>A long read</h1>
<p>${"Some words that make up a real article body. ".repeat(30)}</p></article></body></html>`;

const fakeFetch: FetchPage = async (url) => ({ url, html: articleHtml });

async function setUp(fetchPage?: FetchPage) {
  const { app, logs, container } = createTestContainer({
    captureLogs: true,
    ...(fetchPage && { fetchPage }),
  });
  const { cookie } = await signUpOwner(app);
  return { app, logs, container, cookie, api: apiClient(app, cookie) };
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
    expect(first.item).toMatchObject({
      status: "inbox",
      title: "example.com/a?utm_source=x",
      fetchStatus: "pending",
    });
    expect(second.status).toBe(200);
    expect(second.item.id).toBe(first.item.id);
  });

  it("tells whether the item has a title of its own yet", async () => {
    const { api } = await setUp();

    const { item } = await saveItem(api, { url: "https://example.com/b" });
    const renamed = await api.patch(`/api/items/${item.id}`, { title: "My notes" });

    expect(item.untitled).toBe(true);
    expect(ItemSummary.parse(await renamed.json()).untitled).toBe(false);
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

  it("returns the word count of items with text and none for items without", async () => {
    const { api, container } = await setUp(fakeFetch);
    const { item: read } = await saveItem(api, { url: "https://example.com/read" });
    await container.jobs.runDue();
    const { item: unfetched } = await saveItem(api, { url: "https://example.com/later" });

    const { items } = ItemListResponse.parse(await (await api.get("/api/items")).json());

    expect(items.find((i) => i.id === read.id)?.wordCount).toBeGreaterThan(0);
    expect(items.find((i) => i.id === unfetched.id)).not.toHaveProperty("wordCount");
  });

  it("rejects an invalid limit", async () => {
    const { api } = await setUp();

    const res = await api.get("/api/items?limit=500");

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: { code: "invalid_query" } });
  });
});

describe("GET /api/items?q=", () => {
  it("returns relevance results with snippets, combined with the other params", async () => {
    const { api, container } = await setUp(fakeFetch);
    const { item } = await saveItem(api, { url: "https://example.com/read" });
    await container.jobs.runDue();

    const found = ItemListResponse.parse(await (await api.get("/api/items?q=real+article")).json());
    const archived = ItemListResponse.parse(
      await (await api.get("/api/items?q=real+article&status=archived")).json(),
    );

    expect(found.items.map((i) => i.id)).toEqual([item.id]);
    const [snippet] = found.items[0]?.snippets ?? [];
    const match = snippet?.matches[0];
    expect(match && snippet?.text.slice(match.start, match.start + match.length)).toBe("real");
    expect(archived.items).toEqual([]);
  });

  it("returns where each passage is: paragraph, or time in a transcript", async () => {
    const { api, container } = await setUp();
    const { item } = await saveItem(api, { url: "https://example.com/talk" });
    const store = createStore(container.db, { kind: "all" });
    store.chunks.replaceForItem(item.id, [
      { text: "A zeppelin in the page text." },
      { text: "A zeppelin in the talk.", startSeconds: 1122 },
    ]);

    const body = ItemListResponse.parse(await (await api.get("/api/items?q=zeppelin")).json());

    const snippets = body.items[0]?.snippets ?? [];
    expect(snippets.map((s) => [s.paragraph, s.time])).toEqual(
      expect.arrayContaining([
        [1, undefined],
        [undefined, 1122],
      ]),
    );
  });

  it("answers like a plain list for filters only or a blank q", async () => {
    const { api } = await setUp();
    const { item } = await saveItem(api, { url: "https://example.com/a", tags: ["rust"] });

    for (const q of ["tag:rust", "%20%20"]) {
      const body = ItemListResponse.parse(await (await api.get(`/api/items?q=${q}`)).json());
      expect(body.items.map((i) => i.id)).toEqual([item.id]);
      expect(body.items[0]?.snippets).toBeUndefined();
    }
  });

  it("returns an empty list, not an error, for an unknown tag or messy syntax", async () => {
    const { api } = await setUp();
    await saveItem(api, { url: "https://example.com/a" });

    for (const q of ["tag:nope", encodeURIComponent('NEAR( "AND * -)')]) {
      const res = await api.get(`/api/items?q=${q}`);
      expect(res.status).toBe(200);
      expect(ItemListResponse.parse(await res.json()).items).toEqual([]);
    }
  });
});

describe("GET /api/items/:id", () => {
  it("returns the extracted metadata and content once fetched; the list has no content", async () => {
    const { api, container } = await setUp(fakeFetch);
    const { item } = await saveItem(api, { url: "https://example.com/read" });
    await container.jobs.runDue();

    const detail = ItemDetail.parse(await (await api.get(`/api/items/${item.id}`)).json());
    expect(detail).toMatchObject({
      title: "A long read",
      type: "article",
      fetchStatus: "ok",
      description: "Worth it",
      contentMd: expect.stringContaining("Some words that make up"),
      wordCount: expect.any(Number),
    });

    const list = await (await api.get("/api/items")).text();
    expect(list).toContain("A long read");
    expect(list).not.toContain("contentMd");
  });

  it("returns the author, publication date and transcript, and none when the item has none", async () => {
    const { api, container } = await setUp(fakeFetch);
    const { item } = await saveItem(api, { url: "https://example.com/video" });
    await container.jobs.runDue();
    const bare = ItemDetail.parse(await (await api.get(`/api/items/${item.id}`)).json());
    expect(bare.transcript).toBeUndefined();

    const store = createStore(container.db, { kind: "all" });
    const at = new Date("2026-03-01T10:00:00.000Z");
    store.items.saveFetchResult(item.id, {
      title: "A talk",
      titleSource: "extracted",
      type: "video",
      fetchStatus: "ok",
      fetchedAt: at,
      updatedAt: at,
      author: "Ada Lovelace",
      publishedAt: at,
    });
    store.itemTranscripts.replace({
      itemId: item.id,
      language: "en",
      isAutoGenerated: true,
      segments: [{ start: 0, text: "Hello" }],
      chapters: [{ start: 0, title: "Intro" }],
      updatedAt: at,
    });

    const detail = ItemDetail.parse(await (await api.get(`/api/items/${item.id}`)).json());
    expect(detail).toMatchObject({
      author: "Ada Lovelace",
      publishedAt: "2026-03-01T10:00:00.000Z",
      transcript: {
        language: "en",
        isAutoGenerated: true,
        segments: [{ start: 0, text: "Hello" }],
        chapters: [{ start: 0, title: "Intro" }],
      },
    });
  });

  it("shows the error code of a failed fetch", async () => {
    const { api, container } = await setUp();
    const { item } = await saveItem(api, { url: "https://example.com/x" });
    container.db.$client.exec("UPDATE jobs SET max_attempts = 1");
    await container.jobs.runDue();

    const detail = ItemDetail.parse(await (await api.get(`/api/items/${item.id}`)).json());
    expect(detail).toMatchObject({ fetchStatus: "failed", fetchError: "unknown" });
  });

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
      tags: ["Reading"],
      readAt: expect.any(String),
      archivedAt: expect.any(String),
    });
  });
});

describe("POST /api/items/:id/refetch", () => {
  it("answers 202 with the item back in pending", async () => {
    const { api, container } = await setUp();
    const { item } = await saveItem(api, { url: "https://example.com/x" });
    container.db.$client.exec(
      "UPDATE items SET fetch_status = 'failed', fetch_error = 'fetch_timeout'",
    );

    const res = await api.post(`/api/items/${item.id}/refetch`, {});

    expect(res.status).toBe(202);
    const body = ItemSummary.parse(await res.json());
    expect(body.fetchStatus).toBe("pending");
    expect(body.fetchError).toBeUndefined();
  });

  it("needs the reorganize level and an existing item", async () => {
    const { app, cookie, api: owner } = await setUp();
    const { item } = await saveItem(owner, { url: "https://example.com/x" });
    const add = apiClient(app, (await createTestApiKey(app, cookie, "add")).key);
    const reorganize = apiClient(app, (await createTestApiKey(app, cookie, "reorganize")).key);

    expect((await add.post(`/api/items/${item.id}/refetch`, {})).status).toBe(403);
    expect((await reorganize.post(`/api/items/${item.id}/refetch`, {})).status).toBe(202);
    expect((await owner.post("/api/items/missing/refetch", {})).status).toBe(404);
  });
});

describe("editing an item", () => {
  it("edits the description and marks it edited", async () => {
    const { api } = await setUp();
    const { item } = await saveItem(api, { url: "https://a.example/x" });

    expect((await api.patch(`/api/items/${item.id}`, { description: "Mine" })).status).toBe(200);
    const detail = ItemDetail.parse(await (await api.get(`/api/items/${item.id}`)).json());

    expect(detail).toMatchObject({ description: "Mine", editedFields: ["description"] });
    await api.patch(`/api/items/${item.id}`, { description: null });
    const cleared = ItemDetail.parse(await (await api.get(`/api/items/${item.id}`)).json());
    expect(cleared.description).toBeUndefined();
  });

  it("answers 409 item_exists with the other item when the URL is taken", async () => {
    const { api } = await setUp();
    const { item } = await saveItem(api, { url: "https://a.example/x" });
    const { item: other } = await saveItem(api, { url: "https://b.example/y" });

    const res = await api.patch(`/api/items/${item.id}`, { url: "https://b.example/y" });

    expect(res.status).toBe(409);
    const { error } = z
      .object({ error: z.object({ code: z.string(), details: ItemExistsDetails }) })
      .parse(await res.json());
    expect(error).toEqual({ code: "item_exists", details: { id: other.id, inTrash: false } });
  });

  it("pastes the text and uses the fetched value again", async () => {
    const { api } = await setUp();
    const { item } = await saveItem(api, { url: "https://a.example/x" });

    const pasted = await api.put(`/api/items/${item.id}/content`, {
      markdown: "# Notes\n\nMy text",
    });
    expect(pasted.status).toBe(200);
    expect(ItemDetail.parse(await pasted.json())).toMatchObject({
      contentMd: "# Notes\n\nMy text",
      fetchStatus: "ok",
      fetchedVia: "user",
      editedFields: ["content"],
    });

    const reset = await api.post(`/api/items/${item.id}/reset`, { fields: ["content"] });
    expect(reset.status).toBe(202);
    expect(ItemDetail.parse(await reset.json())).toMatchObject({
      fetchStatus: "pending",
      editedFields: [],
    });
    expect((await api.put(`/api/items/${item.id}/content`, { markdown: " " })).status).toBe(400);
    expect((await api.post(`/api/items/${item.id}/reset`, { fields: ["type"] })).status).toBe(400);
  });

  it("needs the reorganize level", async () => {
    const { app, cookie, api } = await setUp();
    const { item } = await saveItem(api, { url: "https://a.example/x" });
    const add = apiClient(app, (await createTestApiKey(app, cookie, "add")).key);
    const reorganize = apiClient(app, (await createTestApiKey(app, cookie, "reorganize")).key);

    expect((await add.put(`/api/items/${item.id}/content`, { markdown: "x" })).status).toBe(403);
    expect((await add.post(`/api/items/${item.id}/reset`, { fields: ["title"] })).status).toBe(403);
    expect((await add.patch(`/api/items/${item.id}`, { description: "x" })).status).toBe(403);
    expect((await reorganize.put(`/api/items/${item.id}/content`, { markdown: "x" })).status).toBe(
      200,
    );
  });
});

describe("POST /api/items/refetch", () => {
  it("fetches several items again and lists the ids it ignored", async () => {
    const { api } = await setUp();
    const { item: a } = await saveItem(api, { url: "https://a.example/x" });
    const { item: b } = await saveItem(api, { url: "https://b.example/y" });

    const res = await api.post("/api/items/refetch", { ids: [a.id, b.id, "missing"] });

    expect(res.status).toBe(202);
    expect(RefetchItemsResponse.parse(await res.json())).toEqual({
      refetched: [a.id, b.id],
      ignored: ["missing"],
    });
  });

  it("needs the reorganize level and at least one id", async () => {
    const { app, cookie, api } = await setUp();
    const { item } = await saveItem(api, { url: "https://a.example/x" });
    const add = apiClient(app, (await createTestApiKey(app, cookie, "add")).key);

    expect((await add.post("/api/items/refetch", { ids: [item.id] })).status).toBe(403);
    expect((await api.post("/api/items/refetch", { ids: [] })).status).toBe(400);
  });
});

describe("POST /api/items/organize", () => {
  it("moves several items out of their project and adds tags", async () => {
    const { api } = await setUp();
    const { item: a } = await saveItem(api, { url: "https://a.example/x" });
    const { item: b } = await saveItem(api, { url: "https://b.example/y" });

    const res = await api.post("/api/items/organize", {
      ids: [a.id, b.id, "missing"],
      projectId: null,
      addTags: ["read-later"],
    });

    expect(res.status).toBe(200);
    expect(OrganizeItemsResponse.parse(await res.json())).toEqual({
      updated: [a.id, b.id],
      ignored: ["missing"],
    });
    const detail = ItemDetail.parse(await (await api.get(`/api/items/${a.id}`)).json());
    expect(detail.tags).toEqual(["read-later"]);
  });

  it("needs the reorganize level and something to change", async () => {
    const { app, cookie, api } = await setUp();
    const { item } = await saveItem(api, { url: "https://a.example/x" });
    const add = apiClient(app, (await createTestApiKey(app, cookie, "add")).key);

    expect((await add.post("/api/items/organize", { ids: [item.id], addTags: ["t"] })).status).toBe(
      403,
    );
    expect((await api.post("/api/items/organize", { ids: [item.id] })).status).toBe(400);
    expect(
      (await api.post("/api/items/organize", { ids: [item.id], projectId: "nope" })).status,
    ).toBe(404);
  });
});

describe("GET /api/items?q=type:", () => {
  it.each(["video", "post"])(
    "finds only the items of type %s and shows the duration",
    async (type) => {
      const { api, container } = await setUp();
      const { item: typed } = await saveItem(api, { url: "https://example.com/typed" });
      const { item: other } = await saveItem(api, { url: "https://example.com/other" });
      container.db.$client
        .prepare("UPDATE items SET type = ?, duration_seconds = 90 WHERE id = ?")
        .run(type, typed.id);

      const found = ItemListResponse.parse(
        await (await api.get(`/api/items?q=type:${type}`)).json(),
      );
      const excluded = ItemListResponse.parse(
        await (await api.get(`/api/items?q=-type:${type}`)).json(),
      );

      expect(found.items).toMatchObject([{ id: typed.id, type, durationSeconds: 90 }]);
      expect(excluded.items.map((i) => i.id)).toEqual([other.id]);
    },
  );
});

describe("items that only kept the link", () => {
  const placeholder = async (url: string) => ({
    url,
    html: "<html><head><title>Reddit</title></head><body><p>Please wait</p></body></html>",
  });

  it("are limited, say what was tried and are found with is:limited", async () => {
    const { api, container } = await setUp(placeholder);
    const { item } = await saveItem(api, {
      url: "https://www.reddit.com/r/keebs/comments/1/corne/",
    });
    await container.jobs.runDue();

    const detail = ItemDetail.parse(await (await api.get(`/api/items/${item.id}`)).json());
    const limited = ItemListResponse.parse(await (await api.get("/api/items?q=is:limited")).json());

    expect(detail).toMatchObject({
      fetchStatus: "limited",
      fetchError: "generic_page",
      fetchedVia: "page",
      fetchTried: ["reddit", "page", "oembed", "metadata"],
    });
    expect(limited.items.map((i) => i.id)).toEqual([item.id]);
  });
});

describe("DELETE /api/items/:id", () => {
  it("moves the item to the trash and answers its deletion", async () => {
    const { api } = await setUp();
    const { item } = await saveItem(api, { url: "https://a.com" });

    const res = await api.delete(`/api/items/${item.id}`);

    expect(res.status).toBe(200);
    const { deletionId } = DeleteItemResponse.parse(await res.json());
    expect((await api.get(`/api/items/${item.id}`)).status).toBe(404);
    expect((await api.get(`/api/trash/${deletionId}`)).status).toBe(200);
  });
});

describe("agentName", () => {
  it("names the API key that saved an item, and is absent for your own", async () => {
    const { app, cookie, api: owner } = await setUp();
    const { key } = await createTestApiKey(app, cookie, "add");
    const agent = apiClient(app, key);
    const { item: byAgent } = await saveItem(agent, { url: "https://a.com" });
    const { item: byOwner } = await saveItem(owner, { url: "https://b.com" });

    expect(byAgent.agentName).toBe("add key");
    expect(byOwner.agentName).toBeUndefined();

    const list = ItemListResponse.parse(await (await owner.get("/api/items")).json());
    const names = Object.fromEntries(list.items.map((i) => [i.id, i.agentName]));
    expect(names[byAgent.id]).toBe("add key");
    expect(names[byOwner.id]).toBeUndefined();

    const detail = ItemDetail.parse(await (await owner.get(`/api/items/${byAgent.id}`)).json());
    expect(detail.agentName).toBe("add key");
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
    expect(item.createdBy).toMatch(/^apiKey:/);

    expect((await api.patch(`/api/items/${item.id}`, { title: "x" })).status).toBe(403);
    expect((await api.delete(`/api/items/${item.id}`)).status).toBe(403);
  });

  it("a reorganize key can edit, and delete only with Can delete", async () => {
    const { app, cookie, api: owner } = await setUp();
    const { item } = await saveItem(owner, { url: "https://a.com" });
    const plain = apiClient(app, (await createTestApiKey(app, cookie, "reorganize")).key);
    const deleter = apiClient(app, (await createTestApiKey(app, cookie, "reorganize", true)).key);

    expect((await plain.patch(`/api/items/${item.id}`, { title: "x" })).status).toBe(200);
    const refused = await plain.delete(`/api/items/${item.id}`);
    expect(refused.status).toBe(403);
    expect(await refused.json()).toMatchObject({ error: { code: "delete_not_allowed" } });
    expect((await deleter.delete(`/api/items/${item.id}`)).status).toBe(200);
  });

  it("anonymous callers get 401", async () => {
    const { app } = await setUp();

    expect((await app.request("/api/items")).status).toBe(401);
  });
});

describe("GET /api/items/counts", () => {
  it("counts live items per status and in total, leaving out trashed ones", async () => {
    const { api } = await setUp();
    const a = await saveItem(api, { url: "https://example.com/a" });
    const b = await saveItem(api, { url: "https://example.com/b" });
    const c = await saveItem(api, { url: "https://example.com/c" });
    const gone = await saveItem(api, { url: "https://example.com/gone" });
    await api.patch(`/api/items/${b.item.id}`, { status: "read" });
    await api.patch(`/api/items/${c.item.id}`, { status: "archived" });
    await api.delete(`/api/items/${gone.item.id}`);

    const res = await api.get("/api/items/counts");

    expect(res.status).toBe(200);
    expect(ItemStatusCounts.parse(await res.json())).toEqual({
      all: 3,
      inbox: 1,
      read: 1,
      archived: 1,
    });
    expect(a.item.status).toBe("inbox");
  });

  it("is all zeros with no items", async () => {
    const { api } = await setUp();

    expect(ItemStatusCounts.parse(await (await api.get("/api/items/counts")).json())).toEqual({
      all: 0,
      inbox: 0,
      read: 0,
      archived: 0,
    });
  });
});

describe("GET /api/items/:id/related", () => {
  it("lists related items, reads its limit, and answers 404 for a missing item", async () => {
    const { api, app, cookie } = await setUp();
    const first = await saveItem(api, { url: "https://a.com/1", tags: ["zeppelins"] });
    const second = await saveItem(api, { url: "https://a.com/2", tags: ["zeppelins"] });
    const reader = apiClient(app, (await createTestApiKey(app, cookie, "read")).key);

    const res = await reader.get(`/api/items/${first.item.id}/related?limit=1`);

    expect(res.status).toBe(200);
    const body = RelatedItemsResponse.parse(await res.json());
    expect(body.items.map((item) => item.id)).toEqual([second.item.id]);
    expect((await api.get(`/api/items/${first.item.id}/related?limit=21`)).status).toBe(400);
    expect((await api.get("/api/items/missing/related")).status).toBe(404);
  });
});
