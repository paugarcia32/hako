import { ExportListResponse, ExportSummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { apiClient, createTestApiKey, createTestContainer, signUpOwner } from "../testing/index.js";

async function setUp() {
  const { app, container } = createTestContainer();
  const { cookie } = await signUpOwner(app);
  const owner = apiClient(app, cookie);
  await owner.post("/api/items", { url: "https://example.com/a", tags: ["css"] });
  return { app, cookie, container, owner };
}

describe("exports", () => {
  it("exports the library in the background and downloads it as an attachment", async () => {
    const { owner, container } = await setUp();

    const res = await owner.post("/api/exports", { format: "html" });
    const created = ExportSummary.parse(await res.json());
    expect(res.status).toBe(202);
    expect(created).toMatchObject({ status: "queued", scope: { kind: "library" } });
    await container.jobs.runDue();

    const done = ExportSummary.parse(await (await owner.get(`/api/exports/${created.id}`)).json());
    const file = await owner.get(`/api/exports/${created.id}/file`);
    const html = await file.text();

    expect(done).toMatchObject({ status: "done", itemCount: 1 });
    expect(done.expiresAt).toBeDefined();
    expect(file.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(file.headers.get("content-disposition")).toBe(`attachment; filename="${done.filename}"`);
    expect(html).toContain('HREF="https://example.com/a"');
    expect(html).toContain('TAGS="css"');
    expect(Number(file.headers.get("content-length"))).toBe(done.bytes);
  });

  it("lists the exports and answers 409 for a file that is not ready", async () => {
    const { owner } = await setUp();
    const created = ExportSummary.parse(
      await (await owner.post("/api/exports", { format: "csv" })).json(),
    );

    const list = ExportListResponse.parse(await (await owner.get("/api/exports")).json());
    const file = await owner.get(`/api/exports/${created.id}/file`);

    expect(list.exports.map((e) => e.id)).toEqual([created.id]);
    expect(file.status).toBe(409);
    expect(await file.json()).toMatchObject({ error: { code: "export_not_done" } });
  });

  it("refuses an unknown project and a missing format", async () => {
    const { owner } = await setUp();

    const project = await owner.post("/api/exports", {
      format: "csv",
      scope: { kind: "project", projectId: "nope" },
    });
    const noFormat = await owner.post("/api/exports", {});

    expect(project.status).toBe(404);
    expect(noFormat.status).toBe(400);
  });

  it("lets a read-only API key export", async () => {
    const { app, cookie } = await setUp();
    const key = await createTestApiKey(app, cookie, "read");

    const res = await apiClient(app, key.key).post("/api/exports", { format: "hako" });

    expect(res.status).toBe(202);
  });
});
