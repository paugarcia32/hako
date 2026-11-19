import { describe, expect, it } from "vitest";
import { createItemService } from "../items/item-service.js";
import { withOperation } from "../operations/with-operation.js";
import { createProjectService } from "../projects/project-service.js";
import { createTagService } from "../tags/tag-service.js";
import { createTestRuntime, keyActor, user } from "../testing/index.js";
import { rewriteSmartViews } from "./rewrite-smart-views.js";
import { createSmartViewService } from "./smart-view-service.js";

function setUp() {
  const runtime = createTestRuntime();
  return {
    ...runtime,
    views: createSmartViewService(runtime),
    items: createItemService(runtime),
    projects: createProjectService(runtime),
    tags: createTagService(runtime),
  };
}

function tagId(tags: ReturnType<typeof createTagService>, name: string): string {
  const tag = tags.list().find((t) => t.name === name);
  if (!tag) throw new Error(`No tag ${name}`);
  return tag.id;
}

function viewUpdates(store: ReturnType<typeof createTestRuntime>["store"]) {
  return store.activity
    .list()
    .filter((r) => r.action === "smart_view.updated")
    .map(({ actor, targetId, data }) => ({ actor, targetId, data }));
}

describe("smart view rewrites", () => {
  it("follows a project rename, quoting names with spaces", () => {
    const { views, projects, store } = setUp();
    const project = projects.create(user, { name: "Hako" });
    const view = views.create(user, {
      name: "V",
      query: "wal project:HAKO,infra -status:archived",
    });

    projects.update(keyActor("reorganize"), project.id, { name: "Side projects" });

    expect(views.get(view.id).query).toBe('wal project:"Side projects",infra -status:archived');
    expect(viewUpdates(store)).toEqual([
      {
        actor: "apiKey:key-reorganize",
        targetId: view.id,
        data: {
          query: {
            from: "wal project:HAKO,infra -status:archived",
            to: 'wal project:"Side projects",infra -status:archived',
          },
          reason: "project.renamed",
        },
      },
    ]);
  });

  it("follows a tag rename, including negated filters", () => {
    const { views, items, tags } = setUp();
    items.create(user, { url: "https://a.com", tags: ["go"] });
    const view = views.create(user, { name: "V", query: "tag:rust,go -tag:go" });

    tags.update(user, tagId(tags, "go"), { name: "Golang" });

    expect(views.get(view.id).query).toBe("tag:rust,Golang -tag:Golang");
  });

  it("does not write views that do not mention the name", () => {
    const { views, items, tags, store } = setUp();
    items.create(user, { url: "https://a.com", tags: ["go"] });
    const other = views.create(user, { name: "Other", query: "tag:gopher project:go" });
    const before = views.get(other.id);

    tags.update(user, tagId(tags, "go"), { name: "golang" });

    expect(views.get(other.id)).toEqual(before);
    expect(viewUpdates(store)).toEqual([]);
  });

  it("replaces and dedupes values on a tag merge", () => {
    const runtime = setUp();
    const { views, store } = runtime;
    const view = views.create(user, { name: "V", query: "tag:docker,docker2 tag:docker2" });

    withOperation(runtime, user, "Merged tags", (op) =>
      rewriteSmartViews(op, { key: "tag", from: ["docker2"], to: "docker", reason: "tag.merged" }),
    );

    expect(views.get(view.id).query).toBe("tag:docker tag:docker");
    expect(viewUpdates(store)[0]?.data).toEqual({
      query: { from: "tag:docker,docker2 tag:docker2", to: "tag:docker tag:docker" },
      reason: "tag.merged",
    });
  });

  it("leaves views alone when a project or tag is deleted", () => {
    const { views, items, projects, tags } = setUp();
    const project = projects.create(user, { name: "Hako" });
    items.create(user, { url: "https://a.com", tags: ["go"] });
    const view = views.create(user, { name: "V", query: "tag:go project:hako" });

    tags.delete(user, [tagId(tags, "go")]);
    projects.delete(user, project.id, "keep");

    expect(views.get(view.id)).toMatchObject({
      query: "tag:go project:hako",
      brokenRefs: [
        { key: "tag", value: "go" },
        { key: "project", value: "hako" },
      ],
    });
  });
});
