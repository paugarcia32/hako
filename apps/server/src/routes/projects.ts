import { CreateProjectInput, type ProjectListResponse, UpdateProjectInput } from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { parseJson } from "../http/parse-json.js";
import { requireLevel } from "../http/require-level.js";
import type { AppEnv } from "../models/app-env.js";
import { toProjectSummary } from "../presenters/project-summary.js";

export const projects = new Hono<AppEnv>()
  .get("/", requireLevel("read"), (c) => {
    const body: ProjectListResponse = {
      projects: c.var.container.services.projects.list().map(toProjectSummary),
    };
    return c.json(body);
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
  .delete("/:id", requireLevel("reorganize"), (c) => {
    c.var.container.services.projects.delete(currentActor(c), c.req.param("id"));
    return c.body(null, 204);
  });
