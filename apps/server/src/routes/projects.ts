import {
  CreateProjectInput,
  DeleteProjectQuery,
  type DeleteProjectResult,
  type ProjectListResponse,
  ReorderProjects,
  UpdateProjectInput,
} from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { parseJson } from "../http/parse-json.js";
import { parseQuery } from "../http/parse-query.js";
import { requireDelete } from "../http/require-delete.js";
import { requireLevel } from "../http/require-level.js";
import type { AppEnv } from "../models/app-env.js";
import { toProjectDetail, toProjectSummary } from "../presenters/project-summary.js";

export const projects = new Hono<AppEnv>()
  .get("/", requireLevel("read"), (c) => {
    const body: ProjectListResponse = {
      projects: c.var.container.services.projects.list().map(toProjectSummary),
    };
    return c.json(body);
  })
  .put("/order", requireLevel("reorganize"), async (c) => {
    const { ids } = await parseJson(c, ReorderProjects);
    const body: ProjectListResponse = {
      projects: c.var.container.services.projects
        .reorder(currentActor(c), ids)
        .map(toProjectSummary),
    };
    return c.json(body);
  })
  .get("/:id", requireLevel("read"), (c) => {
    return c.json(toProjectDetail(c.var.container.services.projects.get(c.req.param("id"))));
  })
  .post("/", requireLevel("reorganize"), async (c) => {
    const input = await parseJson(c, CreateProjectInput);
    const project = c.var.container.services.projects.create(currentActor(c), input);
    return c.json(toProjectSummary(project), 201);
  })
  .patch("/:id", requireLevel("reorganize"), async (c) => {
    const input = await parseJson(c, UpdateProjectInput);
    const project = c.var.container.services.projects.update(
      currentActor(c),
      c.req.param("id"),
      input,
    );
    return c.json(toProjectSummary(project));
  })
  .delete("/:id", requireDelete(), (c) => {
    const { items } = parseQuery(c, DeleteProjectQuery);
    const id = c.req.param("id");
    const body: DeleteProjectResult = c.var.container.services.projects.delete(
      currentActor(c),
      id,
      items,
    );
    c.var.log.info({ projectId: id, items }, "project moved to trash");
    return c.json(body);
  });
