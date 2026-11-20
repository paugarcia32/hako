import { ExternalError } from "@hako/core/errors";
import type { FetchImage } from "@hako/extractors";
import { ItemDetail, ItemListResponse, ItemSummary } from "@hako/schemas";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  apiClient,
  createTestApiKey,
  createTestContainer,
  signUpOwner,
  testBaseUrl,
} from "../testing/index.js";

async function png(width: number, height: number): Promise<Uint8Array<ArrayBuffer>> {
  const image = sharp({ create: { width, height, channels: 3, background: "#225588" } });
  return new Uint8Array(await image.png().toBuffer());
}

async function setUp() {
  const served = new Map<string, Uint8Array>();
  const fetchImage: FetchImage = async (url) => {
    const bytes = served.get(url);
    if (!bytes) throw new ExternalError("fetch_http_4xx", "Not found", { url });
    return { url, bytes };
  };
  const { app } = createTestContainer({ fetchImage });
  const { cookie } = await signUpOwner(app);
  const owner = apiClient(app, cookie);
  const res = await owner.post("/api/items", { url: "https://a.example/x" });
  const item = ItemSummary.parse(await res.json());
  async function upload(itemId: string, file: Uint8Array<ArrayBuffer>, credential = cookie) {
    const form = new FormData();
    form.set("file", new Blob([file], { type: "image/png" }), "cover.png");
    const auth: Record<string, string> = credential.startsWith("hako_")
      ? { Authorization: `Bearer ${credential}` }
      : { Cookie: credential };
    return app.request(`${testBaseUrl}/api/items/${itemId}/image`, {
      method: "PUT",
      headers: { ...auth, Origin: testBaseUrl },
      body: form,
    });
  }
  return { app, cookie, owner, item, served, upload };
}

describe("PUT /api/items/:id/image", () => {
  it("stores an uploaded file and serves its sizes with long cache headers", async () => {
    const { owner, item, upload } = await setUp();

    const res = await upload(item.id, await png(900, 600));
    const detail = ItemDetail.parse(await res.json());
    const card = await owner.get(`/api/assets/${detail.image?.id}/card`);

    expect(res.status).toBe(200);
    expect(detail.image).toMatchObject({ width: 900, height: 600 });
    expect(detail.editedFields).toContain("image");
    expect(card.status).toBe(200);
    expect(card.headers.get("content-type")).toBe("image/webp");
    expect(card.headers.get("cache-control")).toContain("immutable");
    expect((await sharp(new Uint8Array(await card.arrayBuffer())).metadata()).width).toBe(640);
  });

  it("takes an image URL", async () => {
    const { owner, item, served } = await setUp();
    served.set("https://img.example/cover.png", await png(800, 400));

    const res = await owner.put(`/api/items/${item.id}/image`, {
      url: "https://img.example/cover.png",
    });

    expect(res.status).toBe(200);
    expect(ItemDetail.parse(await res.json()).image).toMatchObject({ width: 800 });
  });

  it("answers 400 with a reason for unusable images and bad input", async () => {
    const { owner, item, upload } = await setUp();

    const small = await upload(item.id, await png(40, 40));
    const notUrl = await owner.put(`/api/items/${item.id}/image`, { url: "javascript:alert(1)" });

    expect(small.status).toBe(400);
    expect(await small.json()).toMatchObject({ error: { code: "image_too_small" } });
    expect(notUrl.status).toBe(400);
  });

  it("needs the reorganize level", async () => {
    const { app, cookie, item, upload } = await setUp();
    const add = (await createTestApiKey(app, cookie, "add")).key;
    const reorganize = (await createTestApiKey(app, cookie, "reorganize")).key;

    expect((await upload(item.id, await png(400, 300), add)).status).toBe(403);
    expect((await upload(item.id, await png(400, 300), reorganize)).status).toBe(200);
  });
});

describe("DELETE /api/items/:id/image", () => {
  it("removes the image and lists the item without it", async () => {
    const { owner, item, upload } = await setUp();
    await upload(item.id, await png(400, 300));

    const res = await owner.delete(`/api/items/${item.id}/image`);
    const list = ItemListResponse.parse(await (await owner.get("/api/items")).json());

    expect(res.status).toBe(200);
    expect(ItemDetail.parse(await res.json()).image).toBeUndefined();
    expect(list.items[0]?.image).toBeUndefined();
  });
});

describe("GET /api/assets/:id/:size", () => {
  it("answers 404 for unknown assets, sizes and paths", async () => {
    const { owner, item, upload } = await setUp();
    const detail = ItemDetail.parse(await (await upload(item.id, await png(400, 300))).json());

    expect((await owner.get("/api/assets/unknown/card")).status).toBe(404);
    expect((await owner.get(`/api/assets/${detail.image?.id}/huge`)).status).toBe(404);
    expect((await owner.get("/api/assets/..%2F..%2Fhako.db/card")).status).toBe(404);
  });

  it("needs a signed-in user or a key", async () => {
    const { app, item, upload } = await setUp();
    const detail = ItemDetail.parse(await (await upload(item.id, await png(400, 300))).json());

    const res = await app.request(`${testBaseUrl}/api/assets/${detail.image?.id}/card`);

    expect(res.status).toBe(401);
  });
});
