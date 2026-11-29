import { mkdtempSync, rmSync, utimesSync } from "node:fs";
import { mkdir, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { insertTestUser } from "@hako/db/testing";
import { ExternalError } from "@hako/errors";
import type { FetchImage } from "@hako/extractors";
import sharp from "sharp";
import { describe, expect, it, onTestFinished } from "vitest";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "../errors.js";
import { createFetchItemHandler } from "../ingestion/fetch-item-handler.js";
import { createItemService } from "../items/item-service.js";
import { trackOperations } from "../operations/operation-tracking.js";
import {
  createTestRuntime,
  keyActor,
  pageItemFetcher,
  testJobContext,
  user,
} from "../testing/index.js";
import { createTrashService } from "../trash/trash-service.js";
import { createUndoService } from "../undo/undo-service.js";
import { createAssetStore } from "./create-asset-store.js";
import { enqueueImageBackfill } from "./enqueue-image-backfill.js";
import { storeItemImageJobType } from "./image-jobs.js";
import { createImageService } from "./image-service.js";
import { createStoreItemImageHandler } from "./store-item-image-handler.js";
import { createSweepAssetsHandler } from "./sweep-assets-handler.js";

const hour = 60 * 60 * 1000;

async function png(width: number, height: number): Promise<Uint8Array> {
  const image = sharp({ create: { width, height, channels: 3, background: "#225588" } });
  return new Uint8Array(await image.png().toBuffer());
}

function setUp() {
  const runtime = createTestRuntime();
  const dataDir = mkdtempSync(join(tmpdir(), "hako-assets-"));
  onTestFinished(() => rmSync(dataDir, { recursive: true, force: true }));
  const assets = createAssetStore(dataDir);
  const served = new Map<string, Uint8Array>();
  const fetchImage: FetchImage = async (url) => {
    const bytes = served.get(url);
    if (!bytes) throw new ExternalError("fetch_http_4xx", "Not found", { url });
    return { url, bytes };
  };
  const deps = { ...runtime, assets, fetchImage };
  const items = createItemService(runtime);
  const images = createImageService(deps);
  const undo = createUndoService(runtime);
  const trash = createTrashService(runtime);
  const storeHandler = createStoreItemImageHandler(deps);
  const sweep = createSweepAssetsHandler(deps);
  const { ctx } = testJobContext();
  const save = (url = "https://blog.example/post") => items.create(user, { url }).item;
  const storeImage = (itemId: string, candidates: string[]) =>
    storeHandler.run({ itemId, candidates }, ctx);
  const runSweep = () => sweep.run({}, ctx);
  const folders = async () => (await readdir(join(dataDir, "assets")).catch(() => [])).sort();
  return {
    ...runtime,
    dataDir,
    assets,
    served,
    items,
    images,
    undo,
    trash,
    ctx,
    save,
    storeImage,
    runSweep,
    folders,
    fetchImage,
  };
}

async function lastOperation(work: () => Promise<unknown>): Promise<string> {
  const { result, operations } = trackOperations(work);
  await result;
  const id = operations.at(-1)?.id;
  if (!id) throw new Error("The mutation created no operation");
  return id;
}

describe("storing the fetched image", () => {
  it("stores the first candidate Hako can use, in three sizes", async () => {
    const { served, save, storeImage, store, images } = setUp();
    served.set("https://cdn.example/icon.png", await png(32, 32));
    served.set("https://cdn.example/cover.png", await png(1200, 630));
    const item = save();

    await storeImage(item.id, [
      "https://cdn.example/missing.png",
      "https://cdn.example/icon.png",
      "https://cdn.example/cover.png",
    ]);

    const image = store.items.findById(item.id)?.image;
    expect(image).toMatchObject({
      width: 1200,
      height: 630,
      originUrl: "https://cdn.example/cover.png",
    });
    const card = await images.read(image?.id ?? "", "card");
    expect((await sharp(card).metadata()).width).toBe(640);
  });

  it("leaves the item without image when no candidate works", async () => {
    const { save, storeImage, store, folders } = setUp();
    const item = save();

    await storeImage(item.id, ["https://cdn.example/missing.png"]);

    expect(store.items.findById(item.id)?.image).toBeUndefined();
    expect(store.items.findById(item.id)?.fetchStatus).toBe("pending");
    expect(await folders()).toEqual([]);
  });

  it("doesn't replace an image the user chose", async () => {
    const { served, save, storeImage, store, images } = setUp();
    served.set("https://cdn.example/cover.png", await png(800, 400));
    const item = save();
    await images.setImage(user, item.id, { kind: "file", bytes: await png(500, 500) });

    await storeImage(item.id, ["https://cdn.example/cover.png"]);

    expect(store.items.findById(item.id)?.image).toMatchObject({ width: 500, height: 500 });
  });

  it("is queued by a fetch that found images, unless the image is edited or the same", async () => {
    const { save, store, enqueue, enqueued, now, images } = setUp();
    const page = `<html><head><title>A post with a cover</title>
      <meta property="og:image" content="https://cdn.example/cover.png"></head>
      <body><article><p>${"Words about the post. ".repeat(60)}</p></article></body></html>`;
    const handler = createFetchItemHandler({
      store,
      now,
      enqueue,
      fetchItem: pageItemFetcher(async (url) => ({ url, html: page })),
    });
    const { ctx } = testJobContext();
    const item = save();
    const queued = () => enqueued.filter((job) => job.type === storeItemImageJobType);

    await handler.run({ itemId: item.id }, ctx);
    expect(queued().map((job) => job.payload)).toEqual([
      { itemId: item.id, candidates: ["https://cdn.example/cover.png"] },
    ]);

    await images.setImage(user, item.id, { kind: "file", bytes: await png(400, 300) });
    await handler.run({ itemId: item.id }, ctx);
    expect(queued()).toHaveLength(1);
  });
});

describe("changing the image", () => {
  it("uploads a file, marks the image edited, and undo puts the fetched one back", async () => {
    const { served, save, storeImage, store, images, undo } = setUp();
    served.set("https://cdn.example/cover.png", await png(800, 400));
    const item = save();
    await storeImage(item.id, ["https://cdn.example/cover.png"]);
    const fetched = store.items.findById(item.id)?.image;

    const changed = await lastOperation(async () =>
      images.setImage(user, item.id, { kind: "file", bytes: await png(600, 600) }),
    );
    const after = store.items.findById(item.id);
    expect(after?.image).toMatchObject({ width: 600, height: 600 });
    expect(after?.editedFields).toContain("image");

    undo.undo(user, changed);

    const undone = store.items.findById(item.id);
    expect(undone?.image).toEqual(fetched);
    expect(undone?.editedFields).not.toContain("image");
  });

  it("takes an image URL", async () => {
    const { served, save, store, images } = setUp();
    served.set("https://img.example/mine.png", await png(700, 350));
    const item = save();

    await images.setImage(user, item.id, { kind: "url", url: "https://img.example/mine.png" });

    expect(store.items.findById(item.id)?.image).toMatchObject({
      originUrl: "https://img.example/mine.png",
    });
  });

  it("refuses images that are too small or not images, and needs the reorganize level", async () => {
    const { save, images } = setUp();
    const item = save();
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>');

    await expect(
      images.setImage(user, item.id, { kind: "file", bytes: await png(50, 50) }),
    ).rejects.toThrow(ValidationError);
    await expect(images.setImage(user, item.id, { kind: "file", bytes: svg })).rejects.toThrow(
      ValidationError,
    );
    await expect(
      images.setImage(keyActor("add"), item.id, { kind: "file", bytes: await png(400, 300) }),
    ).rejects.toThrow(ForbiddenError);
    await expect(
      images.setImage(user, "missing", { kind: "file", bytes: await png(400, 300) }),
    ).rejects.toThrow(NotFoundError);
  });

  it("removes the image, keeps it removed after a refetch, and undo brings it back", async () => {
    const { served, save, storeImage, store, images, undo } = setUp();
    served.set("https://cdn.example/cover.png", await png(800, 400));
    const item = save();
    await storeImage(item.id, ["https://cdn.example/cover.png"]);

    const removed = await lastOperation(async () => images.removeImage(user, item.id));
    await storeImage(item.id, ["https://cdn.example/cover.png"]);
    expect(store.items.findById(item.id)?.image).toBeUndefined();

    undo.undo(user, removed);
    expect(store.items.findById(item.id)?.image).toMatchObject({ width: 800 });
  });

  it("does nothing when there is no image to remove", () => {
    const { save, images } = setUp();
    const item = save();

    expect(trackOperations(() => images.removeImage(user, item.id)).operations).toEqual([]);
  });

  it("doesn't undo over a newer image", async () => {
    const { save, images, undo } = setUp();
    const item = save();
    const first = await lastOperation(async () =>
      images.setImage(user, item.id, { kind: "file", bytes: await png(400, 300) }),
    );
    await images.setImage(user, item.id, { kind: "file", bytes: await png(500, 300) });

    expect(() => undo.undo(user, first)).toThrow(ConflictError);
  });

  it("uses the fetched image again", async () => {
    const { save, store, images, items, enqueued } = setUp();
    const item = save();
    await images.setImage(user, item.id, { kind: "file", bytes: await png(400, 300) });
    enqueued.length = 0;

    items.resetFields(user, item.id, ["image"]);

    const after = store.items.findById(item.id);
    expect(after?.image).toBeUndefined();
    expect(after?.editedFields).not.toContain("image");
    expect(enqueued.map((job) => job.type)).toEqual(["fetch_item"]);
  });
});

describe("sweeping unused images", () => {
  it("keeps a replaced image for the undo window, then removes it", async () => {
    const { save, images, store, runSweep, advance, folders } = setUp();
    const item = save();
    await images.setImage(user, item.id, { kind: "file", bytes: await png(400, 300) });
    const first = store.items.findById(item.id)?.image?.id ?? "";
    await images.setImage(user, item.id, { kind: "file", bytes: await png(500, 300) });

    await runSweep();
    expect(store.assets.find(first)).toBeDefined();
    advance(hour + 1000);
    await runSweep();

    expect(store.assets.find(first)).toBeUndefined();
    expect(await folders()).toEqual([store.items.findById(item.id)?.image?.id]);
  });

  it("keeps the images of trashed items, and removes them once the item is purged", async () => {
    const { save, images, store, trash, runSweep, dataDir, folders, now } = setUp();
    const item = save();
    await images.setImage(user, item.id, { kind: "file", bytes: await png(400, 300) });
    const assetId = store.items.findById(item.id)?.image?.id ?? "";
    trash.trashOne(user, item.id);
    await runSweep();
    expect(await folders()).toEqual([assetId]);

    store.items.delete(item.id);
    const past = new Date(now().getTime() - 2 * hour);
    utimesSync(join(dataDir, "assets", assetId), past, past);
    await runSweep();

    expect(await folders()).toEqual([]);
  });

  it("removes unfinished writes, but not recent ones", async () => {
    const { dataDir, runSweep, folders, now } = setUp();
    await mkdir(join(dataDir, "assets", "old-asset.tmp"), { recursive: true });
    await mkdir(join(dataDir, "assets", "new-asset.tmp"), { recursive: true });
    const past = new Date(now().getTime() - 2 * hour);
    utimesSync(join(dataDir, "assets", "old-asset.tmp"), past, past);

    await runSweep();

    expect(await folders()).toEqual(["new-asset.tmp"]);
  });
});

describe("image backfill", () => {
  it("queues the fetched image of older items once", () => {
    const { save, store, enqueue, enqueued, now } = setUp();
    const item = save();
    store.items.saveFetchResult(item.id, {
      title: "Old item",
      titleSource: "extracted",
      imageUrl: "https://cdn.example/old.png",
      type: "link",
      fetchStatus: "ok",
      fetchedAt: now(),
      updatedAt: now(),
    });
    enqueued.length = 0;

    expect(enqueueImageBackfill({ store, enqueue, now })).toBe(1);
    expect(enqueueImageBackfill({ store, enqueue, now })).toBe(0);
    expect(enqueued[0]?.payload).toEqual({
      itemId: item.id,
      candidates: ["https://cdn.example/old.png"],
    });
  });
});

describe("reading images", () => {
  it("answers NotFoundError for unknown ids and paths", async () => {
    const { images } = setUp();

    await expect(images.read("nope", "card")).rejects.toThrow(NotFoundError);
    await expect(images.read("../hako.db", "card")).rejects.toThrow(NotFoundError);
  });

  it("doesn't serve the image of another user's item", async () => {
    const runtime = setUp();
    const { served, save, storeImage, store, db, stores, assets, fetchImage } = runtime;
    served.set("https://cdn.example/cover.png", await png(1200, 630));
    const item = save();
    await storeImage(item.id, ["https://cdn.example/cover.png"]);
    const imageId = store.items.findById(item.id)?.image?.id ?? "";
    const other = insertTestUser(db, "other@example.com");
    const theirs = createImageService({
      ...runtime,
      store: stores.forUser(other),
      assets,
      fetchImage,
    });

    await expect(theirs.read(imageId, "card")).rejects.toThrow(NotFoundError);
  });
});
