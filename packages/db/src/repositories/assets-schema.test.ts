import { describe, expect, it } from "vitest";
import type { AssetRecord } from "../models/asset-record.js";
import { createTestStore } from "../testing/create-test-store.js";
import { createTestDb } from "../testing/index.js";

const at = new Date("2026-01-01T00:00:00.000Z");
const later = (minutes: number) => new Date(at.getTime() + minutes * 60_000);

function setUp() {
  const { db } = createTestDb();
  const store = createTestStore(db);
  const insertItem = (id: string, extra = "") =>
    db.$client
      .prepare(
        `INSERT INTO items (user_id, id, url, url_normalized, title, type, status, created_by, created_at, updated_at${extra ? ", image_url, edited_fields" : ""})
         VALUES ('user-owner@example.com', ?, ?, ?, 'Item', 'link', 'inbox', 'user', 0, 0${extra ? ", ?, ?" : ""})`,
      )
      .run(id, `https://a.com/${id}`, `https://a.com/${id}`, ...(extra ? extra.split("|") : []));
  insertItem("i1");
  const asset = (id: string, extra: Partial<AssetRecord> = {}): AssetRecord => ({
    id,
    itemId: "i1",
    kind: "image",
    source: "fetched",
    originUrl: `https://cdn.example/${id}.jpg`,
    mimeType: "image/webp",
    width: 1600,
    height: 900,
    bytes: 1234,
    sha256: "abc",
    createdAt: at,
    ...extra,
  });
  return { db, store, asset, insertItem };
}

describe("assets table", () => {
  it("round-trips an asset and shows it as the item's image", () => {
    const { store, asset } = setUp();
    store.assets.insert(asset("a1"));
    store.items.setImage("i1", "a1", at);

    expect(store.assets.find("a1")).toEqual(asset("a1"));
    expect(store.items.findById("i1")?.image).toEqual({
      id: "a1",
      width: 1600,
      height: 900,
      originUrl: "https://cdn.example/a1.jpg",
    });
  });

  it("marks the previous image released when the item points elsewhere, and back", () => {
    const { store, asset } = setUp();
    store.assets.insert(asset("a1"));
    store.assets.insert(asset("a2"));
    store.items.setImage("i1", "a1", at);

    store.items.setImage("i1", "a2", later(5));
    expect(store.assets.find("a1")?.releasedAt).toEqual(later(5));
    store.items.setImage("i1", "a1", later(6));

    expect(store.assets.find("a1")?.releasedAt).toBeUndefined();
    expect(store.assets.find("a2")?.releasedAt).toEqual(later(6));
  });

  it("lists unused assets released (or never used) before the cutoff", () => {
    const { store, asset } = setUp();
    store.assets.insert(asset("used"));
    store.assets.insert(asset("never-used"));
    store.assets.insert(asset("replaced-long-ago"));
    store.assets.insert(asset("replaced-just-now"));
    store.items.setImage("i1", "replaced-long-ago", at);
    store.items.setImage("i1", "replaced-just-now", later(10));
    store.items.setImage("i1", "used", later(119));

    const ids = store.assets.listReleasedBefore(later(60)).map((a) => a.id);

    expect(ids.sort()).toEqual(["never-used", "replaced-long-ago"]);
  });

  it("deletes assets with their item, and clears the item's image when its asset goes", () => {
    const { db, store, asset } = setUp();
    store.assets.insert(asset("a1"));
    store.items.setImage("i1", "a1", at);

    store.assets.delete("a1");
    expect(store.items.findById("i1")?.image).toBeUndefined();
    store.assets.insert(asset("a2"));
    db.$client.exec("DELETE FROM items");

    expect(store.assets.listIds()).toEqual([]);
  });

  it("lists items whose fetched image isn't stored yet, unless the image is edited", () => {
    const { store, asset, insertItem } = setUp();
    insertItem("with-url", "https://cdn.example/x.jpg|[]");
    insertItem("edited", 'https://cdn.example/y.jpg|["image"]');
    insertItem("stored", "https://cdn.example/z.jpg|[]");
    store.assets.insert(asset("a1", { itemId: "stored" }));
    store.items.setImage("stored", "a1", at);

    expect(store.items.listImagesToStore()).toEqual([
      { id: "with-url", imageUrl: "https://cdn.example/x.jpg" },
    ]);
  });
});
