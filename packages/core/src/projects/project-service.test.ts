import { describe, expect, it } from "vitest";
import { ConflictError, ForbiddenError, NotFoundError } from "../errors.js";
import { createItemService } from "../items/item-service.js";
import { createTestRuntime, keyActor, user } from "../testing/index.js";
import { createProjectService } from "./project-service.js";

function setUp() {
  const runtime = createTestRuntime();
  return {
    ...runtime,
    items: createItemService(runtime),
    projects: createProjectService(runtime),
  };
}

describe("projectService", () => {
  it("creates projects and lists them with item counts", () => {
    const { items, projects } = setUp();
    const work = projects.create(user, { name: " Work ", description: "Day job" });
    projects.create(user, { name: "home" });
    items.create(user, { url: "https://a.com", projectId: work.id });
    items.create(user, { url: "https://b.com", projectId: work.id });

    expect(projects.list().map((p) => [p.name, p.description, p.itemCount])).toEqual([
      ["Work", "Day job", 2],
      ["home", undefined, 0],
    ]);
  });

  it("rejects a name already used, ignoring case", () => {
    const { projects } = setUp();
    projects.create(user, { name: "Work" });

    expect(() => projects.create(user, { name: "WORK" })).toThrow(ConflictError);
  });

  it("renames, allowing a case-only change but not another project's name", () => {
    const { projects } = setUp();
    const work = projects.create(user, { name: "Work" });
    projects.create(user, { name: "Home" });

    expect(projects.update(user, work.id, { name: "work" }).name).toBe("work");
    expect(() => projects.update(user, work.id, { name: "home" })).toThrow(ConflictError);
  });

  it("clears the description with an empty string", () => {
    const { projects } = setUp();
    const work = projects.create(user, { name: "Work", description: "x" });

    expect(projects.update(user, work.id, { description: "" }).description).toBeUndefined();
  });

  it("deletes a project and leaves its items without a project", () => {
    const { items, projects } = setUp();
    const work = projects.create(user, { name: "Work" });
    const { item } = items.create(user, { url: "https://a.com", projectId: work.id });

    projects.delete(user, work.id, "keep");

    expect(projects.list()).toEqual([]);
    expect(items.get(item.id).project).toBeUndefined();
  });

  it("needs reorganize to create, change or delete", () => {
    const { projects } = setUp();
    const work = projects.create(user, { name: "Work" });
    const add = keyActor("add");

    expect(() => projects.create(add, { name: "X" })).toThrow(ForbiddenError);
    expect(() => projects.update(add, work.id, { name: "X" })).toThrow(ForbiddenError);
    expect(() => projects.delete(add, work.id, "keep")).toThrow(ForbiddenError);
  });

  it("throws NotFoundError for an unknown project", () => {
    const { projects } = setUp();

    expect(() => projects.update(user, "missing", { name: "X" })).toThrow(NotFoundError);
    expect(() => projects.delete(user, "missing", "keep")).toThrow(NotFoundError);
  });

  it("logs creation, rename and deletion", () => {
    const { projects, store, items } = setUp();
    const work = projects.create(user, { name: "Work" });
    items.create(user, { url: "https://a.com", projectId: work.id });
    projects.update(user, work.id, { name: "Job" });
    projects.update(user, work.id, { description: "paid" });
    projects.delete(user, work.id, "keep");

    const rows = store.activity.list().filter((r) => r.targetType === "project");
    expect(rows.map(({ action, data }) => ({ action, data }))).toEqual([
      { action: "project.created", data: { name: "Work", color: "slate", icon: "dot" } },
      { action: "project.renamed", data: { name: { from: "Work", to: "Job" } } },
      { action: "project.updated", data: { description: { to: "paid" } } },
      {
        action: "project.deleted",
        data: {
          items: "keep",
          count: 1,
          deletionId: expect.any(String),
          itemIds: [expect.any(String)],
          name: "Job",
        },
      },
    ]);
  });
});
