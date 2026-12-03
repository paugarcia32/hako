import {
  AddAgentNoteInput,
  CreateItemInput,
  type DeleteItemResponse,
  defaultRelatedItems,
  ItemListQuery,
  type ItemListResponse,
  type ItemStatusCounts,
  OrganizeItemsInput,
  type OrganizeItemsResponse,
  RefetchItemsInput,
  type RefetchItemsResponse,
  RelatedItemsQuery,
  type RelatedItemsResponse,
  ResetItemFieldsInput,
  type SaveItemResponse,
  SetItemContentInput,
  SetUserNoteInput,
  TrashItemsInput,
  type TrashItemsResponse,
  UpdateItemInput,
} from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { currentServices } from "../http/current-services.js";
import { parseImageInput } from "../http/parse-image-input.js";
import { parseJson } from "../http/parse-json.js";
import { parseQuery } from "../http/parse-query.js";
import { requireDelete } from "../http/require-delete.js";
import { requireLevel } from "../http/require-level.js";
import { requireSession } from "../http/require-session.js";
import { uploadLimit } from "../http/upload-limit.js";
import type { AppEnv } from "../models/app-env.js";
import { toItemDetail, toItemSummary, toListedItem } from "../presenters/item-summary.js";
import { toItemNotes, toNote } from "../presenters/note.js";
import { toItemChanges, toItemListFilter, toOrganizeChanges } from "./item-filters.js";

export const items = new Hono<AppEnv>()
  .post("/", requireLevel("add"), async (c) => {
    const input = await parseJson(c, CreateItemInput);
    const saved = currentServices(c).items.create(currentActor(c), input);
    const { item, created, restoredFromTrash } = saved;
    if (created) c.var.log.info({ itemId: item.id, url: item.url }, "item saved");
    if (restoredFromTrash) c.var.log.info({ itemId: item.id }, "item restored by saving it again");
    const body: SaveItemResponse = toItemSummary(item);
    if (restoredFromTrash) body.restoredFromTrash = true;
    return c.json(body, created ? 201 : 200);
  })
  .post("/trash", requireDelete(), async (c) => {
    const { ids } = await parseJson(c, TrashItemsInput);
    const result = currentServices(c).trash.trash(currentActor(c), ids);
    const body: TrashItemsResponse = { trashed: result.trashed, ignored: result.ignored };
    if (result.deletionId) body.deletionId = result.deletionId;
    c.var.log.info(
      { trashed: result.trashed.length, ignored: result.ignored.length },
      "items moved to trash",
    );
    return c.json(body);
  })
  .post("/refetch", requireLevel("reorganize"), async (c) => {
    const { ids } = await parseJson(c, RefetchItemsInput);
    const body: RefetchItemsResponse = currentServices(c).items.refetchMany(currentActor(c), ids);
    c.var.log.info(
      { refetched: body.refetched.length, ignored: body.ignored.length },
      "items refetch requested",
    );
    return c.json(body, 202);
  })
  .post("/organize", requireLevel("reorganize"), async (c) => {
    const input = await parseJson(c, OrganizeItemsInput);
    const body: OrganizeItemsResponse = currentServices(c).items.organizeMany(
      currentActor(c),
      input.ids,
      toOrganizeChanges(input),
    );
    c.var.log.info(
      { updated: body.updated.length, ignored: body.ignored.length },
      "items organized",
    );
    return c.json(body);
  })
  .get("/", requireLevel("read"), (c) => {
    const filter = toItemListFilter(parseQuery(c, ItemListQuery));
    const page = currentServices(c).items.list(filter);
    const body: ItemListResponse = { items: page.items.map((item) => toListedItem(item, page)) };
    if (page.groups) body.groups = page.groups;
    if (page.nextCursor) body.nextCursor = page.nextCursor;
    return c.json(body);
  })
  .get("/counts", requireLevel("read"), (c) => {
    const body: ItemStatusCounts = currentServices(c).items.statusCounts();
    return c.json(body);
  })
  .get("/:id", requireLevel("read"), (c) => {
    const found = currentServices(c).items.getWithContent(c.req.param("id"));
    return c.json(toItemDetail(found));
  })
  .get("/:id/related", requireLevel("read"), (c) => {
    const { limit = defaultRelatedItems } = parseQuery(c, RelatedItemsQuery);
    const related = currentServices(c).items.related(c.req.param("id"), limit);
    const body: RelatedItemsResponse = { items: related.map(toItemSummary) };
    return c.json(body);
  })
  .patch("/:id", requireLevel("reorganize"), async (c) => {
    const changes = toItemChanges(await parseJson(c, UpdateItemInput));
    const item = currentServices(c).items.update(currentActor(c), c.req.param("id"), changes);
    return c.json(toItemSummary(item));
  })
  .post("/:id/refetch", requireLevel("reorganize"), (c) => {
    const item = currentServices(c).items.refetch(currentActor(c), c.req.param("id"));
    c.var.log.info({ itemId: item.id, url: item.url }, "item refetch requested");
    return c.json(toItemSummary(item), 202);
  })
  .put("/:id/content", requireLevel("reorganize"), async (c) => {
    const { markdown } = await parseJson(c, SetItemContentInput);
    const items = currentServices(c).items;
    const item = items.setContent(currentActor(c), c.req.param("id"), markdown);
    c.var.log.info({ itemId: item.id, length: markdown.length }, "item text pasted");
    return c.json(toItemDetail(items.getWithContent(item.id)));
  })
  .post("/:id/reset", requireLevel("reorganize"), async (c) => {
    const { fields } = await parseJson(c, ResetItemFieldsInput);
    const items = currentServices(c).items;
    const item = items.resetFields(currentActor(c), c.req.param("id"), fields);
    c.var.log.info({ itemId: item.id, fields }, "item fields reset to the fetched values");
    return c.json(toItemDetail(items.getWithContent(item.id)), 202);
  })
  .put("/:id/image", requireLevel("reorganize"), uploadLimit, async (c) => {
    const input = await parseImageInput(c);
    const items = currentServices(c).items;
    const item = await currentServices(c).images.setImage(
      currentActor(c),
      c.req.param("id"),
      input,
    );
    c.var.log.info({ itemId: item.id, from: input.kind }, "item image changed");
    return c.json(toItemDetail(items.getWithContent(item.id)));
  })
  .delete("/:id/image", requireLevel("reorganize"), (c) => {
    const items = currentServices(c).items;
    const item = currentServices(c).images.removeImage(currentActor(c), c.req.param("id"));
    c.var.log.info({ itemId: item.id }, "item image removed");
    return c.json(toItemDetail(items.getWithContent(item.id)));
  })
  .get("/:id/file", requireLevel("read"), async (c) => {
    const file = await currentServices(c).files.read(c.req.param("id"));
    return c.body(file.bytes, 200, {
      "Content-Type": file.contentType,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(file.filename)}`,
      // The file is data: whatever it contains, the browser may show it but never run it.
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=31536000, immutable",
    });
  })
  .get("/:id/notes", requireLevel("read"), (c) => {
    const notes = currentServices(c).notes.list(c.req.param("id"));
    return c.json(toItemNotes(notes));
  })
  .put("/:id/note", requireSession, async (c) => {
    const { bodyMd } = await parseJson(c, SetUserNoteInput);
    const itemId = c.req.param("id");
    const notes = currentServices(c).notes.setMine(currentActor(c), itemId, bodyMd);
    c.var.log.info({ itemId, length: bodyMd.length }, "item note saved");
    return c.json(toItemNotes(notes));
  })
  .post("/:id/notes", requireLevel("add"), async (c) => {
    const { bodyMd } = await parseJson(c, AddAgentNoteInput);
    const itemId = c.req.param("id");
    const note = currentServices(c).notes.addAgentNote(currentActor(c), itemId, bodyMd);
    c.var.log.info({ itemId, noteId: note.id }, "agent note added");
    return c.json(toNote(note), 201);
  })
  .delete("/:id/notes/:noteId", requireSession, (c) => {
    const itemId = c.req.param("id");
    const noteId = c.req.param("noteId");
    const notes = currentServices(c).notes.deleteAgentNote(currentActor(c), itemId, noteId);
    c.var.log.info({ itemId, noteId }, "agent note deleted");
    return c.json(toItemNotes(notes));
  })
  .delete("/:id", requireDelete(), (c) => {
    const id = c.req.param("id");
    const body: DeleteItemResponse = {
      deletionId: currentServices(c).trash.trashOne(currentActor(c), id),
    };
    c.var.log.info({ itemId: id }, "item moved to trash");
    return c.json(body);
  });
