import { ItemSummary, ProjectListResponse, ProjectSummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { apiClient, createTestApiKey, createTestContainer, signUpOwner } from "../testing/index.js";

async function setUp() {
  const { app } = createTestContainer();
  const { cookie } = await signUpOwner(app);
  return { app, cookie, api: apiClient(app, cookie) };
}

describe("/api/projects", () => {
  it("creates projects and lists them with item counts", async () => {
    const { api } = await setUp();
    const res = await api.post("/api/projects", { name: "Work", description: "Day job" });
    expect(res.status).toBe(201);
    const work = ProjectSummary.parse(await res.json());
    await api.post("/api/items", { url: "https://a.com", projectId: work.id });

    const list = ProjectListResponse.parse(await (await api.get("/api/projects")).json());

    expect(list.projects).toEqual([
      expect.objectContaining({ name: "Work", description: "Day job", itemCount: 1 }),
    ]);
  });

  it("answers 409 for a duplicate name", async () => {
    const { api } = await setUp();
    await api.post("/api/projects", { name: "Work" });

    const res = await api.post("/api/projects", { name: "work" });

    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ error: { code: "project_exists" } });
  });

  it("renames a project", async () => {
    const { api } = await setUp();
    const work = ProjectSummary.parse(
      await (await api.post("/api/projects", { name: "W" })).json(),
    );

    const res = await api.patch(`/api/projects/${work.id}`, { name: "Work" });

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ name: "Work" });
  });

  it("deletes a project and its items lose it", async () => {
    const { api } = await setUp();
    const work = ProjectSummary.parse(
      await (await api.post("/api/projects", { name: "W" })).json(),
    );
    const item = ItemSummary.parse(
      await (await api.post("/api/items", { url: "https://a.com", projectId: work.id })).json(),
    );

    expect((await api.delete(`/api/projects/${work.id}`)).status).toBe(204);

    const after = ItemSummary.parse(await (await api.get(`/api/items/${item.id}`)).json());
    expect(after.project).toBeUndefined();
    expect((await api.delete(`/api/projects/${work.id}`)).status).toBe(404);
  });

  it("an add key can list but not create projects", async () => {
    const { app, cookie } = await setUp();
    const { key } = await createTestApiKey(app, cookie, "add");
    const api = apiClient(app, key);

    expect((await api.get("/api/projects")).status).toBe(200);
    expect((await api.post("/api/projects", { name: "X" })).status).toBe(403);
  });
});
