import {
  CreateTagInput,
  DismissDuplicateInput,
  type MergePreview,
  MergeTagsInput,
  SimilarTagsQuery,
  type TagDuplicatesResponse,
  TagIdsInput,
  TagListQuery,
  type TagListResponse,
  UpdateTagInput,
} from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { parseJson } from "../http/parse-json.js";
import { parseQuery } from "../http/parse-query.js";
import { requireDelete } from "../http/require-delete.js";
import { requireLevel } from "../http/require-level.js";
import { requireSession } from "../http/require-session.js";
import type { AppEnv } from "../models/app-env.js";
import { toTagDuplicate, toTagSummary } from "../presenters/tag-summary.js";

const largeTagList = 2000;
const slowDuplicatesMs = 50;

export const tags = new Hono<AppEnv>()
  .get("/", requireLevel("read"), (c) => {
    const query = parseQuery(c, TagListQuery);
    const list = c.var.container.services.tags.list(query);
    if (list.length > largeTagList) c.var.log.warn({ count: list.length }, "large tag list");
    const body: TagListResponse = { tags: list.map(toTagSummary) };
    return c.json(body);
  })
  .get("/duplicates", requireLevel("read"), (c) => {
    const started = performance.now();
    const duplicates = c.var.container.services.tags.duplicates();
    const ms = Math.round(performance.now() - started);
    if (ms > slowDuplicatesMs) c.var.log.debug({ ms }, "slow tag duplicate detection");
    const body: TagDuplicatesResponse = { duplicates: duplicates.map(toTagDuplicate) };
    return c.json(body);
  })
  .get("/similar", requireLevel("read"), (c) => {
    const { name } = parseQuery(c, SimilarTagsQuery);
    const body: TagListResponse = {
      tags: c.var.container.services.tags.similar(name).map(toTagSummary),
    };
    return c.json(body);
  })
  .post("/", requireLevel("reorganize"), async (c) => {
    const input = await parseJson(c, CreateTagInput);
    const tag = c.var.container.services.tags.create(currentActor(c), input);
    return c.json(toTagSummary(tag), 201);
  })
  .post("/merge/preview", requireLevel("read"), async (c) => {
    const input = await parseJson(c, MergeTagsInput);
    const body: MergePreview = c.var.container.services.tags.previewMerge(input);
    return c.json(body);
  })
  .post("/merge", requireLevel("reorganize"), async (c) => {
    const input = await parseJson(c, MergeTagsInput);
    const tag = c.var.container.services.tags.merge(currentActor(c), input);
    return c.json(toTagSummary(tag));
  })
  .post("/delete", requireDelete(), async (c) => {
    const { ids } = await parseJson(c, TagIdsInput);
    c.var.container.services.tags.delete(currentActor(c), ids);
    return c.body(null, 204);
  })
  .post("/accept", requireSession, async (c) => {
    const { ids } = await parseJson(c, TagIdsInput);
    const body: TagListResponse = {
      tags: c.var.container.services.tags.accept(currentActor(c), ids).map(toTagSummary),
    };
    return c.json(body);
  })
  .post("/reject", requireSession, async (c) => {
    const { ids } = await parseJson(c, TagIdsInput);
    c.var.container.services.tags.reject(currentActor(c), ids);
    return c.body(null, 204);
  })
  .post("/duplicates/dismiss", requireSession, async (c) => {
    const { tagIds } = await parseJson(c, DismissDuplicateInput);
    c.var.container.services.tags.dismissDuplicate(currentActor(c), tagIds);
    return c.body(null, 204);
  })
  .patch("/:id", requireLevel("reorganize"), async (c) => {
    const input = await parseJson(c, UpdateTagInput);
    const tag = c.var.container.services.tags.update(currentActor(c), c.req.param("id"), input);
    return c.json(toTagSummary(tag));
  })
  .delete("/:id", requireDelete(), (c) => {
    c.var.container.services.tags.delete(currentActor(c), [c.req.param("id")]);
    return c.body(null, 204);
  });
