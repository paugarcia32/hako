import { ItemListResponse, ItemNotesResponse, ItemSummary, Note } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { apiClient, createTestApiKey, createTestContainer, signUpOwner } from "../testing/index.js";

async function setUp() {
  const { app } = createTestContainer();
  const { cookie } = await signUpOwner(app);
  const owner = apiClient(app, cookie);
  const keyClient = async (level: "read" | "add" | "reorganize") =>
    apiClient(app, (await createTestApiKey(app, cookie, level)).key);
  const res = await owner.post("/api/items", { url: "https://a.example/x" });
  const item = ItemSummary.parse(await res.json());
  return { owner, keyClient, item };
}

describe("the user's note", () => {
  it("is saved, read and cleared by the signed-in user", async () => {
    const { owner, item } = await setUp();

    const saved = await owner.put(`/api/items/${item.id}/note`, { bodyMd: "Read this" });
    const listed = ItemNotesResponse.parse(
      await (await owner.get(`/api/items/${item.id}/notes`)).json(),
    );
    const cleared = await owner.put(`/api/items/${item.id}/note`, { bodyMd: "" });

    expect(saved.status).toBe(200);
    expect(listed.mine).toMatchObject({ author: "user", bodyMd: "Read this" });
    expect(ItemNotesResponse.parse(await cleared.json()).mine).toBeUndefined();
  });

  it("can't be written with an API key, whatever its level", async () => {
    const { keyClient, item } = await setUp();
    const reorganize = await keyClient("reorganize");

    expect((await reorganize.put(`/api/items/${item.id}/note`, { bodyMd: "x" })).status).toBe(403);
  });

  it("answers 400 for a note over the limit and 404 for an unknown item", async () => {
    const { owner, item } = await setUp();

    const long = await owner.put(`/api/items/${item.id}/note`, { bodyMd: "x".repeat(100_001) });
    const missing = await owner.put("/api/items/missing/note", { bodyMd: "x" });

    expect(long.status).toBe(400);
    expect(missing.status).toBe(404);
  });
});

describe("agent notes", () => {
  it("are added with an add key and shown with the key's name", async () => {
    const { owner, keyClient, item } = await setUp();
    const add = await keyClient("add");

    const res = await add.post(`/api/items/${item.id}/notes`, { bodyMd: "A summary" });
    const listed = ItemNotesResponse.parse(
      await (await owner.get(`/api/items/${item.id}/notes`)).json(),
    );

    expect(res.status).toBe(201);
    expect(Note.parse(await res.json())).toMatchObject({ author: "agent", authorName: "add key" });
    expect(listed.agents.map((n) => n.bodyMd)).toEqual(["A summary"]);
  });

  it("need the add level, an API key, and a body", async () => {
    const { owner, keyClient, item } = await setUp();
    const read = await keyClient("read");
    const add = await keyClient("add");

    expect((await read.post(`/api/items/${item.id}/notes`, { bodyMd: "x" })).status).toBe(403);
    expect((await owner.post(`/api/items/${item.id}/notes`, { bodyMd: "x" })).status).toBe(403);
    expect((await add.post(`/api/items/${item.id}/notes`, { bodyMd: "  " })).status).toBe(400);
  });

  it("are deleted by the user only", async () => {
    const { owner, keyClient, item } = await setUp();
    const add = await keyClient("add");
    const note = Note.parse(
      await (await add.post(`/api/items/${item.id}/notes`, { bodyMd: "A summary" })).json(),
    );

    expect((await add.delete(`/api/items/${item.id}/notes/${note.id}`)).status).toBe(403);
    const deleted = await owner.delete(`/api/items/${item.id}/notes/${note.id}`);
    expect(deleted.status).toBe(200);
    expect(ItemNotesResponse.parse(await deleted.json()).agents).toEqual([]);
    expect((await owner.delete(`/api/items/${item.id}/notes/${note.id}`)).status).toBe(404);
  });
});

describe("notes in items", () => {
  it("are saved with the item and counted in lists", async () => {
    const { owner, keyClient, item } = await setUp();
    const add = await keyClient("add");
    await add.post(`/api/items/${item.id}/notes`, { bodyMd: "A summary" });
    const res = await owner.post("/api/items", { url: "https://b.example", note: "My note" });
    const saved = ItemSummary.parse(await res.json());

    const list = ItemListResponse.parse(await (await owner.get("/api/items")).json());

    expect(saved.noteCounts).toEqual({ mine: true, agents: 0 });
    expect(list.items.find((i) => i.id === item.id)?.noteCounts).toEqual({
      mine: false,
      agents: 1,
    });
  });

  it("are found by search with a labelled snippet", async () => {
    const { owner, item } = await setUp();
    await owner.put(`/api/items/${item.id}/note`, { bodyMd: "about lighthouses" });

    const list = ItemListResponse.parse(await (await owner.get("/api/items?q=lighthouses")).json());

    expect(list.items.map((i) => i.id)).toEqual([item.id]);
    expect(list.items[0]?.snippets?.[0]?.note).toEqual({ author: "user" });
  });
});
