import { TagListResponse } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { apiClient, createTestApiKey, createTestContainer, signUpOwner } from "../testing/index.js";

async function setUp() {
  const { app } = createTestContainer();
  const { cookie } = await signUpOwner(app);
  const api = apiClient(app, cookie);
  await api.post("/api/items", { url: "https://a.com", tags: ["js", "rust"] });
  await api.post("/api/items", { url: "https://b.com", tags: ["js"] });
  const { tags } = TagListResponse.parse(await (await api.get("/api/tags")).json());
  const idOf = (name: string) => tags.find((t) => t.name === name)?.id ?? "";
  return { app, cookie, api, tags, idOf };
}

describe("/api/tags", () => {
  it("lists tags with item counts", async () => {
    const { tags } = await setUp();

    expect(tags.map((t) => [t.name, t.itemCount])).toEqual([
      ["js", 2],
      ["rust", 1],
    ]);
  });

  it("renames a tag and answers 409 tag_exists for a taken name", async () => {
    const { api, idOf } = await setUp();

    const renamed = await api.patch(`/api/tags/${idOf("js")}`, { name: "JavaScript" });
    expect(renamed.status).toBe(200);
    expect(await renamed.json()).toMatchObject({ name: "javascript", itemCount: 2 });

    const taken = await api.patch(`/api/tags/${idOf("rust")}`, { name: "javascript" });
    expect(taken.status).toBe(409);
    expect(await taken.json()).toMatchObject({ error: { code: "tag_exists" } });
  });

  it("deletes a tag", async () => {
    const { api, idOf } = await setUp();

    expect((await api.delete(`/api/tags/${idOf("rust")}`)).status).toBe(204);

    const { tags } = TagListResponse.parse(await (await api.get("/api/tags")).json());
    expect(tags.map((t) => t.name)).toEqual(["js"]);
  });

  it("an add key can list but not rename", async () => {
    const { app, cookie, idOf } = await setUp();
    const { key } = await createTestApiKey(app, cookie, "add");
    const api = apiClient(app, key);

    expect((await api.get("/api/tags")).status).toBe(200);
    expect((await api.patch(`/api/tags/${idOf("js")}`, { name: "x" })).status).toBe(403);
  });
});
