import {
  AppSettings,
  ItemDetail,
  ItemListResponse,
  JobListResponse,
  operationIdHeader,
  ProjectListResponse,
  SaveItemResponse,
  SmartViewListResponse,
  TagListResponse,
  TrashListResponse,
} from "@hako/schemas";
import { describe, expect, it } from "vitest";
import {
  apiClient,
  createTestApiKey,
  createTestContainer,
  signInAnotherUser,
  signUpOwner,
} from "../testing/index.js";

const otherCredentials = { email: "other@example.com", password: "another long passphrase" };

async function setUp() {
  const test = createTestContainer();
  const owner = apiClient(test.app, (await signUpOwner(test.app)).cookie);
  const { cookie: otherCookie } = await signInAnotherUser(test, otherCredentials);
  const other = apiClient(test.app, otherCookie);

  const project = ProjectListResponse.shape.projects.element.parse(
    await (await owner.post("/api/projects", { name: "Work" })).json(),
  );
  const saved = await owner.post("/api/items", {
    url: "https://owner.example/zeppelin",
    tags: ["rust"],
    projectId: project.id,
  });
  const item = SaveItemResponse.parse(await saved.json());
  await owner.put(`/api/items/${item.id}/note`, { bodyMd: "Mine" });
  await owner.post("/api/smart-views", { name: "Rusty", query: "tag:rust" });
  const trashed = SaveItemResponse.parse(
    await (await owner.post("/api/items", { url: "https://owner.example/old" })).json(),
  );
  const deleted = await owner.delete(`/api/items/${trashed.id}`);
  const operationId = deleted.headers.get(operationIdHeader) ?? "";
  return { ...test, owner, other, otherCookie, project, item, operationId };
}

describe("one user's library, seen by another user", () => {
  it("lists none of its items, tags, projects, views, trash or jobs", async () => {
    const { owner, other } = await setUp();
    const mine = ItemListResponse.parse(await (await owner.get("/api/items?q=zeppelin")).json());
    expect(mine.items).toHaveLength(1);

    const items = ItemListResponse.parse(await (await other.get("/api/items")).json());
    const found = ItemListResponse.parse(await (await other.get("/api/items?q=zeppelin")).json());
    const tags = TagListResponse.parse(await (await other.get("/api/tags")).json());
    const projects = ProjectListResponse.parse(await (await other.get("/api/projects")).json());
    const views = SmartViewListResponse.parse(await (await other.get("/api/smart-views")).json());
    const trash = TrashListResponse.parse(await (await other.get("/api/trash")).json());
    const jobs = JobListResponse.parse(await (await other.get("/api/jobs?status=active")).json());

    expect(items.items).toEqual([]);
    expect(found.items).toEqual([]);
    expect(tags.tags).toEqual([]);
    expect(projects.projects).toEqual([]);
    expect(views.smartViews).toEqual([]);
    expect(trash.deletions).toEqual([]);
    expect(jobs.jobs).toEqual([]);
  });

  it("answers 404 for its items, notes, projects and operations, and changes nothing", async () => {
    const { owner, other, item, project, operationId } = await setUp();

    const responses = await Promise.all([
      other.get(`/api/items/${item.id}`),
      other.patch(`/api/items/${item.id}`, { title: "Taken" }),
      other.get(`/api/items/${item.id}/notes`),
      other.get(`/api/items/${item.id}/related`),
      other.put(`/api/items/${item.id}/note`, { bodyMd: "Theirs" }),
      other.delete(`/api/items/${item.id}`),
      other.get(`/api/projects/${project.id}`),
      other.patch(`/api/projects/${project.id}`, { name: "Taken" }),
      other.post(`/api/operations/${operationId}/undo`, {}),
    ]);

    expect(responses.map((r) => r.status)).toEqual([404, 404, 404, 404, 404, 404, 404, 404, 404]);
    const mine = ItemDetail.parse(await (await owner.get(`/api/items/${item.id}`)).json());
    expect(mine.title).not.toBe("Taken");
    expect(mine.project?.id).toBe(project.id);
    const trash = TrashListResponse.parse(await (await owner.get("/api/trash")).json());
    expect(trash.itemCount).toBe(1);
  });

  it("doesn't let an item join another user's project", async () => {
    const { other, project } = await setUp();

    const res = await other.post("/api/items", { url: "https://a.example", projectId: project.id });

    expect(res.status).toBe(404);
  });

  it("keeps URLs, tag names, project names and settings apart", async () => {
    const { owner, other } = await setUp();

    const theirs = await other.post("/api/items", {
      url: "https://owner.example/zeppelin",
      tags: ["Rust"],
    });
    const theirProject = await other.post("/api/projects", { name: "Work" });
    await other.patch("/api/settings", { trashRetentionDays: 7 });

    expect(theirs.status).toBe(201);
    expect(theirProject.status).toBe(201);
    const ownerItems = ItemListResponse.parse(await (await owner.get("/api/items")).json());
    expect(ownerItems.items.map((i) => i.tags)).toEqual([["rust"]]);
    const settings = AppSettings.parse(await (await owner.get("/api/settings")).json());
    expect(settings.trashRetentionDays).toBe(30);
  });

  it("gives another user's API key that user's library only", async () => {
    const { app, other, otherCookie } = await setUp();
    const key = await createTestApiKey(app, otherCookie, "reorganize");
    const agent = apiClient(app, key.key);
    await other.post("/api/items", { url: "https://other.example/a" });

    const items = ItemListResponse.parse(await (await agent.get("/api/items")).json());

    expect(items.items.map((i) => i.url)).toEqual(["https://other.example/a"]);
  });
});
