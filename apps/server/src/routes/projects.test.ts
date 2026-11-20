import {
  DeleteProjectResult,
  ItemListResponse,
  ItemSummary,
  operationIdHeader,
  ProjectDetail,
  ProjectListResponse,
  ProjectSummary,
  SmartView,
  TrashListResponse,
} from "@hako/schemas";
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
      expect.objectContaining({
        name: "Work",
        description: "Day job",
        itemCount: 1,
        counts: { inbox: 1, read: 0, archived: 0 },
        lastItemAt: expect.any(String),
      }),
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

    const res = await api.delete(`/api/projects/${work.id}`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ deletionId: expect.any(String), itemsUnassigned: 1 });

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

  it("gives projects a color, an icon and a position, and reorders them", async () => {
    const { api } = await setUp();
    const create = async (body: Record<string, unknown>) =>
      ProjectSummary.parse(await (await api.post("/api/projects", body)).json());
    const a = await create({ name: "A" });
    const b = await create({ name: "B", color: "moss", icon: "code" });

    expect([a, b].map((p) => [p.color, p.icon, p.position])).toEqual([
      ["slate", "dot", 0],
      ["moss", "code", 1],
    ]);
    const bad = await api.post("/api/projects", { name: "C", color: "red" });
    expect(bad.status).toBe(400);

    const reordered = await api.put("/api/projects/order", { ids: [b.id, a.id] });
    expect(ProjectListResponse.parse(await reordered.json()).projects.map((p) => p.name)).toEqual([
      "B",
      "A",
    ]);
    expect((await api.put("/api/projects/order", { ids: [a.id] })).status).toBe(400);
  });

  it("shows the item counts by status for the delete dialog", async () => {
    const { api } = await setUp();
    const p = ProjectSummary.parse(await (await api.post("/api/projects", { name: "W" })).json());
    const item = ItemSummary.parse(
      await (await api.post("/api/items", { url: "https://a.com", projectId: p.id })).json(),
    );
    await api.post("/api/items", { url: "https://b.com", projectId: p.id });
    await api.patch(`/api/items/${item.id}`, { status: "archived" });

    const detail = ProjectDetail.parse(await (await api.get(`/api/projects/${p.id}`)).json());

    expect(detail.counts).toEqual({ inbox: 1, read: 0, archived: 1 });
  });

  it("deletes a project with its items into one trash entry that restores as one", async () => {
    const { api } = await setUp();
    const p = ProjectSummary.parse(await (await api.post("/api/projects", { name: "W" })).json());
    await api.post("/api/items", { url: "https://a.com", projectId: p.id });
    const view = SmartView.parse(
      await (await api.post("/api/smart-views", { name: "Work", query: "project:w" })).json(),
    );

    const res = await api.delete(`/api/projects/${p.id}?items=delete`);

    expect(res.headers.get(operationIdHeader)).not.toBeNull();
    const { deletionId } = DeleteProjectResult.parse(await res.json());
    expect(ItemListResponse.parse(await (await api.get("/api/items")).json()).items).toEqual([]);
    const brokenView = SmartView.parse(await (await api.get(`/api/smart-views/${view.id}`)).json());
    expect(brokenView.brokenRefs).toEqual([{ key: "project", value: "w" }]);
    const trash = TrashListResponse.parse(await (await api.get("/api/trash")).json());
    expect(trash.deletions).toMatchObject([
      { id: deletionId, kind: "project", itemCount: 1, project: { name: "W", color: "slate" } },
    ]);

    await api.post("/api/trash/restore", { deletionIds: [deletionId] });

    const items = ItemListResponse.parse(await (await api.get("/api/items")).json()).items;
    expect(items.map((i) => i.project?.id)).toEqual([p.id]);
    expect((await api.delete(`/api/projects/${p.id}?items=move`)).status).toBe(400);
  });

  it("needs Can delete for API keys to delete a project", async () => {
    const { app, cookie, api } = await setUp();
    const p = ProjectSummary.parse(await (await api.post("/api/projects", { name: "W" })).json());
    const plain = apiClient(app, (await createTestApiKey(app, cookie, "reorganize")).key);
    const deleter = apiClient(app, (await createTestApiKey(app, cookie, "reorganize", true)).key);

    expect((await plain.patch(`/api/projects/${p.id}`, { color: "rose" })).status).toBe(200);
    const refused = await plain.delete(`/api/projects/${p.id}`);
    expect(refused.status).toBe(403);
    expect(await refused.json()).toMatchObject({ error: { code: "delete_not_allowed" } });
    expect((await deleter.delete(`/api/projects/${p.id}?items=delete`)).status).toBe(200);
  });
});
