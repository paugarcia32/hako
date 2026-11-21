import type { FetchPage } from "@hako/extractors";
import {
  ItemListResponse,
  ItemStatusCounts,
  ItemSummary,
  JobListResponse,
  MergePreview,
  ProjectListResponse,
  ProjectSummary,
  SmartView,
  SmartViewCounts,
  TagDuplicatesResponse,
  TagListResponse,
} from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { apiClient, createTestApiKey, createTestContainer, signUpOwner } from "../testing/index.js";

// Every listing or count endpoint must hide trashed items. A new one belongs in this suite.
const articleHtml = `<html lang="en"><head><title>Zebra migration notes</title></head><body><article>
<h1>Zebra migration notes</h1><h2>Crossing</h2>
<p>${"Quokka herds cross the river at dawn while observers count them. ".repeat(20)}</p>
</article></body></html>`;

const fakeFetch: FetchPage = async (url) => ({ url, html: articleHtml });

async function setUp() {
  const { app, container } = createTestContainer({ fetchPage: fakeFetch });
  const { cookie } = await signUpOwner(app);
  const api = apiClient(app, cookie);
  const project = ProjectSummary.parse(
    await (await api.post("/api/projects", { name: "Wildlife" })).json(),
  );
  const save = async (url: string) =>
    ItemSummary.parse(
      await (await api.post("/api/items", { url, tags: ["zoo"], projectId: project.id })).json(),
    );
  const trashed = await save("https://example.com/trashed");
  const live = await save("https://other.example/live");
  await container.jobs.runDue();
  const view = SmartView.parse(
    await (await api.post("/api/smart-views", { name: "Zoo", query: "tag:zoo" })).json(),
  );
  expect((await api.delete(`/api/items/${trashed.id}`)).status).toBe(200);
  return { app, cookie, api, project, trashed, live, view };
}

async function listIds(api: ReturnType<typeof apiClient>, query: string): Promise<string[]> {
  const res = await api.get(`/api/items${query}`);
  expect(res.status).toBe(200);
  return ItemListResponse.parse(await res.json()).items.map((i) => i.id);
}

describe("trashed items never leak", () => {
  it.each([
    "",
    "?status=inbox",
    "?tag=zoo",
    "?sort=oldest",
    "?sort=title",
    "?groupBy=project",
    "?groupBy=status",
    "?groupBy=type",
    "?q=tag:zoo",
    "?q=project:wildlife",
    "?q=is:untagged",
    "?q=quokka",
    "?q=zebra",
    "?q=crossing",
    "?q=quokka&sort=newest",
    "?q=quokka&groupBy=project",
    "?q=is:limited",
  ])("hides them from GET /api/items%s", async (query) => {
    const { api, trashed } = await setUp();

    expect(await listIds(api, query)).not.toContain(trashed.id);
  });

  it("hides the jobs of trashed items from GET /api/jobs", async () => {
    const { api, trashed, live } = await setUp();

    const res = await api.get("/api/jobs?status=done");
    const targets = JobListResponse.parse(await res.json()).jobs.map((j) => j.target.id);

    expect(targets).toContain(live.id);
    expect(targets).not.toContain(trashed.id);
  });

  it("still finds the live item, so the queries above do match something", async () => {
    const { api, live } = await setUp();

    for (const query of ["?q=quokka", "?q=crossing", "?tag=zoo", "?groupBy=project"]) {
      expect(await listIds(api, query)).toContain(live.id);
    }
  });

  it("leaves them out of group counts", async () => {
    const { api } = await setUp();

    const body = ItemListResponse.parse(await (await api.get("/api/items?groupBy=project")).json());

    expect(body.groups).toEqual([expect.objectContaining({ count: 1 })]);
  });

  it("leaves them out of project, tag, smart view and status counts", async () => {
    const { api, view } = await setUp();

    const projects = ProjectListResponse.parse(await (await api.get("/api/projects")).json());
    const tags = TagListResponse.parse(await (await api.get("/api/tags")).json());
    const counts = SmartViewCounts.parse(await (await api.get("/api/smart-views/counts")).json());

    expect(projects.projects[0]?.itemCount).toBe(1);
    expect(tags.tags.find((t) => t.name === "zoo")?.itemCount).toBe(1);
    expect(counts[view.id]).toBe(1);
    expect(ItemStatusCounts.parse(await (await api.get("/api/items/counts")).json())).toMatchObject(
      { all: 1, inbox: 1 },
    );
  });

  it("leaves them out of tag filters, similar tags, duplicates and merge previews", async () => {
    const { api } = await setUp();
    await api.post("/api/items", { url: "https://third.example/zoos", tags: ["zoos"] });

    const tags = TagListResponse.parse(await (await api.get("/api/tags?filter=unused")).json());
    const [zoo] = TagListResponse.parse(
      await (await api.get("/api/tags/similar?name=zoo")).json(),
    ).tags;
    const zoos = TagListResponse.parse(await (await api.get("/api/tags")).json()).tags.find(
      (t) => t.name === "zoos",
    );
    const duplicates = TagDuplicatesResponse.parse(
      await (await api.get("/api/tags/duplicates")).json(),
    );
    const preview = MergePreview.parse(
      await (
        await api.post("/api/tags/merge/preview", { sourceIds: [zoo?.id], targetId: zoos?.id })
      ).json(),
    );

    expect(tags.tags).toEqual([]);
    expect(zoo).toMatchObject({ name: "zoo", itemCount: 1 });
    expect(duplicates.duplicates.map((d) => d.to.itemCount)).toEqual([1]);
    expect(preview).toMatchObject({ itemsGaining: 1, itemsAlreadyHaving: 0 });
  });

  it("answers 404 for the item itself, to keys and to the web", async () => {
    const { app, cookie, api, trashed } = await setUp();
    const key = apiClient(app, (await createTestApiKey(app, cookie, "reorganize", true)).key);

    expect((await api.get(`/api/items/${trashed.id}`)).status).toBe(404);
    expect((await key.get(`/api/items/${trashed.id}`)).status).toBe(404);
    expect((await key.get(`/api/items/${trashed.id}/notes`)).status).toBe(404);
    expect((await api.put(`/api/items/${trashed.id}/note`, { bodyMd: "x" })).status).toBe(404);
    expect((await api.patch(`/api/items/${trashed.id}`, { title: "x" })).status).toBe(404);
    expect((await api.get(`/api/trash/items/${trashed.id}`)).status).toBe(200);
  });

  it("hides a trashed project from the project list and item filters", async () => {
    const { api, project, live } = await setUp();

    expect((await api.delete(`/api/projects/${project.id}?items=delete`)).status).toBe(200);

    const projects = ProjectListResponse.parse(await (await api.get("/api/projects")).json());
    expect(projects.projects).toEqual([]);
    expect((await api.get(`/api/projects/${project.id}`)).status).toBe(404);
    expect(await listIds(api, "?q=project:wildlife")).toEqual([]);
    expect(await listIds(api, `?project=${project.id}`)).not.toContain(live.id);
  });
});
