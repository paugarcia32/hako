import {
  ItemSummary,
  MergePreview,
  operationIdHeader,
  TagDuplicatesResponse,
  TagListResponse,
  TagSummary,
} from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { apiClient, createTestApiKey, createTestContainer, signUpOwner } from "../testing/index.js";

type Api = ReturnType<typeof apiClient>;

async function listTags(api: Api, query = "") {
  return TagListResponse.parse(await (await api.get(`/api/tags${query}`)).json()).tags;
}

async function setUp() {
  const { app } = createTestContainer();
  const { cookie } = await signUpOwner(app);
  const api = apiClient(app, cookie);
  await api.post("/api/items", { url: "https://a.com", tags: ["js", "rust"] });
  await api.post("/api/items", { url: "https://b.com", tags: ["js"] });
  const tags = await listTags(api);
  const idOf = (name: string) => tags.find((t) => t.name === name)?.id ?? "";
  const keyApi = async (level: "read" | "add" | "reorganize", canDelete = false) =>
    apiClient(app, (await createTestApiKey(app, cookie, level, canDelete)).key);
  return { app, cookie, api, tags, idOf, keyApi };
}

describe("/api/tags", () => {
  it("lists tags with counts, origin and status, filtered and sorted", async () => {
    const { api, tags } = await setUp();
    await api.post("/api/tags", { name: "Zig" });

    expect(tags.map((t) => [t.name, t.itemCount, t.status, t.createdBy])).toEqual([
      ["js", 2, "confirmed", { kind: "user" }],
      ["rust", 1, "confirmed", { kind: "user" }],
    ]);
    expect((await listTags(api, "?filter=unused&sort=name")).map((t) => t.name)).toEqual(["Zig"]);
    expect((await api.get("/api/tags?sort=size")).status).toBe(400);
  });

  it("creates a tag, keeping its casing, and answers with the operation", async () => {
    const { api } = await setUp();

    const res = await api.post("/api/tags", { name: "TypeScript", description: "Types" });

    expect(res.status).toBe(201);
    expect(res.headers.get(operationIdHeader)).toBeTruthy();
    expect(TagSummary.parse(await res.json())).toMatchObject({
      name: "TypeScript",
      description: "Types",
      itemCount: 0,
    });
  });

  it("allows a case-only rename and answers 409 tag_exists with the existing tag", async () => {
    const { api, idOf } = await setUp();

    const renamed = await api.patch(`/api/tags/${idOf("js")}`, { name: "JS" });
    expect(renamed.status).toBe(200);
    expect(await renamed.json()).toMatchObject({ name: "JS", itemCount: 2 });

    const taken = await api.patch(`/api/tags/${idOf("rust")}`, { name: "js" });
    expect(taken.status).toBe(409);
    expect(await taken.json()).toMatchObject({
      error: { code: "tag_exists", details: { existingTag: { id: idOf("js"), name: "JS" } } },
    });
  });

  it("previews and merges tags", async () => {
    const { api, idOf } = await setUp();
    const input = { sourceIds: [idOf("rust")], targetId: idOf("js") };

    const preview = MergePreview.parse(
      await (await api.post("/api/tags/merge/preview", input)).json(),
    );
    const merged = await api.post("/api/tags/merge", input);

    expect(preview).toEqual({ itemsGaining: 0, itemsAlreadyHaving: 1, smartViewsUpdated: [] });
    expect(merged.status).toBe(200);
    expect(merged.headers.get(operationIdHeader)).toBeTruthy();
    expect((await listTags(api)).map((t) => t.name)).toEqual(["js"]);
  });

  it("deletes one tag or several", async () => {
    const { api, idOf } = await setUp();
    await api.post("/api/tags", { name: "spare" });

    expect((await api.delete(`/api/tags/${idOf("rust")}`)).status).toBe(204);
    const spare = (await listTags(api)).find((t) => t.name === "spare")?.id ?? "";
    expect((await api.post("/api/tags/delete", { ids: [idOf("js"), spare] })).status).toBe(204);

    expect(await listTags(api)).toEqual([]);
  });

  it("keeps agent tags suggested until the user accepts or rejects them", async () => {
    const { api, keyApi } = await setUp();
    const agent = await keyApi("add");
    const item = ItemSummary.parse(
      await (
        await agent.post("/api/items", { url: "https://c.com", tags: ["k8s", "docker2"] })
      ).json(),
    );

    expect(item.suggestedTags).toEqual(["docker2", "k8s"]);
    const agentTags = await listTags(api, "?filter=agents&sort=name");
    expect(agentTags.map((t) => [t.name, t.status, t.createdBy.kind])).toEqual([
      ["docker2", "suggested", "apiKey"],
      ["k8s", "suggested", "apiKey"],
    ]);
    const idOf = (name: string) => agentTags.find((t) => t.name === name)?.id ?? "";

    const accepted = await api.post("/api/tags/accept", { ids: [idOf("k8s")] });
    expect(TagListResponse.parse(await accepted.json()).tags[0]?.status).toBe("confirmed");
    expect((await api.post("/api/tags/reject", { ids: [idOf("docker2")] })).status).toBe(204);
    expect((await listTags(api, "?filter=agents")).map((t) => t.name)).toEqual(["k8s"]);
  });

  it("lists possible duplicates and forgets dismissed ones", async () => {
    const { api, idOf } = await setUp();
    await api.post("/api/items", { url: "https://c.com", tags: ["javascript"] });
    const duplicates = async () =>
      TagDuplicatesResponse.parse(await (await api.get("/api/tags/duplicates")).json()).duplicates;

    const [pair] = await duplicates();
    expect(pair).toMatchObject({
      from: { name: "javascript" },
      to: { name: "js" },
      reason: "alias",
    });

    const dismiss = await api.post("/api/tags/duplicates/dismiss", {
      tagIds: [idOf("js"), pair?.from.id],
    });
    expect(dismiss.status).toBe(204);
    expect(await duplicates()).toEqual([]);
  });

  it("suggests similar tags for a typed name", async () => {
    const { api } = await setUp();
    await api.post("/api/items", { url: "https://c.com", tags: ["docker"] });

    const res = await api.get("/api/tags/similar?name=dockr");

    expect(TagListResponse.parse(await res.json()).tags.map((t) => t.name)).toEqual(["docker"]);
    expect((await api.get("/api/tags/similar")).status).toBe(400);
  });
});

describe("/api/tags permissions", () => {
  it("a read key can list and preview but not create", async () => {
    const { idOf, keyApi } = await setUp();
    const key = await keyApi("read");

    expect((await key.get("/api/tags")).status).toBe(200);
    expect((await key.get("/api/tags/duplicates")).status).toBe(200);
    expect((await key.get("/api/tags/similar?name=js")).status).toBe(200);
    expect(
      (
        await key.post("/api/tags/merge/preview", {
          sourceIds: [idOf("rust")],
          targetId: idOf("js"),
        })
      ).status,
    ).toBe(200);
    expect((await key.post("/api/tags", { name: "x" })).status).toBe(403);
  });

  it("a reorganize key can merge but not delete without Can delete", async () => {
    const { idOf, keyApi } = await setUp();
    const key = await keyApi("reorganize");

    expect((await key.delete(`/api/tags/${idOf("js")}`)).status).toBe(403);
    expect((await key.post("/api/tags/delete", { ids: [idOf("js")] })).status).toBe(403);
    expect(
      (await key.post("/api/tags/merge", { sourceIds: [idOf("rust")], targetId: idOf("js") }))
        .status,
    ).toBe(200);
  });

  it("any key gets 403 on accept, reject and dismiss", async () => {
    const { idOf, keyApi } = await setUp();
    const key = await keyApi("reorganize", true);

    expect((await key.post("/api/tags/accept", { ids: [idOf("js")] })).status).toBe(403);
    expect((await key.post("/api/tags/reject", { ids: [idOf("js")] })).status).toBe(403);
    expect(
      (await key.post("/api/tags/duplicates/dismiss", { tagIds: [idOf("js"), idOf("rust")] }))
        .status,
    ).toBe(403);
  });
});
