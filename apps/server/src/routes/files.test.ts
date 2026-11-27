import { buildPdf } from "@hako/extractors/testing";
import { ItemDetail } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { apiClient, createTestContainer, signUpOwner, testBaseUrl } from "../testing/index.js";

function setUp() {
  const { app } = createTestContainer();
  return signUpOwner(app).then(({ cookie }) => {
    const owner = apiClient(app, cookie);
    async function upload(
      bytes: Uint8Array<ArrayBuffer>,
      name: string,
      extra: Record<string, string | string[]> = {},
    ) {
      const form = new FormData();
      form.set("file", new Blob([bytes]), name);
      for (const [key, value] of Object.entries(extra)) {
        for (const v of [value].flat()) form.append(key, v);
      }
      return app.request(`${testBaseUrl}/api/files`, {
        method: "POST",
        headers: { Cookie: cookie, Origin: testBaseUrl },
        body: form,
      });
    }
    return { app, cookie, owner, upload };
  });
}

describe("POST /api/files", () => {
  it("makes a file item from a PDF, 201, with no URL", async () => {
    const { upload, owner } = await setUp();
    const res = await upload(buildPdf([{ text: "Hello" }], "Report"), "Report.pdf", {
      tags: ["work"],
    });
    const detail = ItemDetail.parse(await res.json());

    expect(res.status).toBe(201);
    expect(detail).toMatchObject({ type: "file", title: "Report", tags: ["work"] });
    expect(detail.url).toBeUndefined();
    expect(detail.file).toMatchObject({ kind: "pdf", mimeType: "application/pdf" });
    expect((await owner.get(`/api/items/${detail.id}`)).status).toBe(200);
  });

  it("answers 200 with the existing item when the same file is sent again", async () => {
    const { upload } = await setUp();
    const bytes = buildPdf([{ text: "Same" }]);
    const first = ItemDetail.parse(await (await upload(bytes, "a.pdf")).json());
    const again = await upload(bytes, "copy.pdf");

    expect(again.status).toBe(200);
    expect(ItemDetail.parse(await again.json()).id).toBe(first.id);
  });

  it("refuses a file Hako cannot read with a readable code", async () => {
    const { upload } = await setUp();
    const res = await upload(
      new TextEncoder().encode("<html></html>") as Uint8Array<ArrayBuffer>,
      "page.html",
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: { code: "file_unsupported" } });
  });

  it("asks for a file in the `file` field", async () => {
    const { app, cookie } = await setUp();
    const form = new FormData();
    form.set("notAFile", "x");
    const res = await app.request(`${testBaseUrl}/api/files`, {
      method: "POST",
      headers: { Cookie: cookie, Origin: testBaseUrl },
      body: form,
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: { code: "invalid_input" } });
  });
});

describe("GET /api/items/:id/file", () => {
  it("serves the original with a type that cannot run and no sniffing", async () => {
    const { upload, owner } = await setUp();
    const bytes = buildPdf([{ text: "Original" }]);
    const detail = ItemDetail.parse(await (await upload(bytes, "doc.pdf")).json());

    const res = await owner.get(`/api/items/${detail.id}/file`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-security-policy")).toBe("default-src 'none'; sandbox");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("cache-control")).toContain("immutable");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(bytes);
  });

  it("serves Markdown as plain text, never as HTML", async () => {
    const { upload, owner } = await setUp();
    const detail = ItemDetail.parse(
      await (
        await upload(
          new TextEncoder().encode("# Title\n\n<script>x</script>") as Uint8Array<ArrayBuffer>,
          "notes.md",
        )
      ).json(),
    );
    const res = await owner.get(`/api/items/${detail.id}/file`);
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(res.headers.get("content-disposition")).toContain("notes.md");
  });

  it("is 404 for an item that has no file", async () => {
    const { owner } = await setUp();
    const created = await owner.post("/api/items", { url: "https://a.example/x" });
    const { id } = (await created.json()) as { id: string };
    expect((await owner.get(`/api/items/${id}/file`)).status).toBe(404);
  });
});
