import {
  ImportDetail,
  ImportEntryPage,
  ImportSummary,
  JobListResponse,
  JobsSummary,
} from "@hako/schemas";
import { describe, expect, it } from "vitest";
import {
  apiClient,
  createTestApiKey,
  createTestContainer,
  signUpOwner,
  testBaseUrl,
} from "../testing/index.js";

const bookmarks = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<DL><p>
    <DT><H3>Reading</H3>
    <DL><p>
        <DT><A HREF="https://example.com/a" ADD_DATE="1700000000">A</A>
        <DT><A HREF="https://example.com/b">B</A>
    </DL><p>
    <DT><A HREF="javascript:void(0)">Bookmarklet</A>
    <DT><A HREF="ftp://example.com/c">C</A>
</DL><p>
`;

async function setUp() {
  const { app, container } = createTestContainer();
  const { cookie } = await signUpOwner(app);
  const owner = apiClient(app, cookie);

  function upload(
    text: string,
    name: string,
    credential: Record<string, string> = { Cookie: cookie },
  ) {
    const form = new FormData();
    form.set("file", new Blob([text]), name);
    return app.request(`${testBaseUrl}/api/imports`, {
      method: "POST",
      headers: { ...credential, Origin: testBaseUrl },
      body: form,
    });
  }

  async function readyImport() {
    const res = await upload(bookmarks, "bookmarks.html");
    const { id } = ImportSummary.parse(await res.json());
    await container.jobs.runDue();
    return id;
  }

  return { app, cookie, container, owner, upload, readyImport };
}

describe("POST /api/imports", () => {
  it("answers 202 while the file is read in the background", async () => {
    const { upload } = await setUp();

    const res = await upload(bookmarks, "bookmarks.html");

    expect(res.status).toBe(202);
    expect(ImportSummary.parse(await res.json())).toMatchObject({
      filename: "bookmarks.html",
      format: "netscape",
      status: "reading",
    });
  });

  it("refuses a file that is not a bookmarks export", async () => {
    const { upload } = await setUp();

    const res = await upload("just some text", "notes.txt");

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: { code: "import_unrecognized" } });
  });

  it("needs the add level", async () => {
    const { app, cookie, upload } = await setUp();
    const key = await createTestApiKey(app, cookie, "read");

    const res = await upload(bookmarks, "bookmarks.html", { Authorization: `Bearer ${key.key}` });

    expect(res.status).toBe(403);
  });
});

describe("an import from preview to done", () => {
  it("shows the preview, starts, and lists the entries by outcome", async () => {
    const { owner, container, readyImport } = await setUp();
    const id = await readyImport();

    const preview = ImportDetail.parse(await (await owner.get(`/api/imports/${id}`)).json());
    expect(preview).toMatchObject({
      status: "ready",
      counts: { total: 3, new: 2, invalid: 1 },
      folders: [{ name: "Reading", count: 2, children: [] }],
    });

    const started = await owner.post(`/api/imports/${id}/start`, { folders: "tags" });
    expect(started.status).toBe(200);
    await container.jobs.runDue();

    const done = ImportDetail.parse(await (await owner.get(`/api/imports/${id}`)).json());
    expect(done).toMatchObject({
      status: "done",
      results: { created: 2, invalid: 1 },
      options: { folders: "tags", duplicates: "skip" },
    });
    expect(done.readStartedAt).toBeDefined();
    expect(done.readFinishedAt).toBeDefined();
    const invalid = ImportEntryPage.parse(
      await (await owner.get(`/api/imports/${id}/entries?outcome=invalid`)).json(),
    );
    expect(invalid.entries.map((e) => [e.url, e.errorCode])).toEqual([
      ["ftp://example.com/c", "url_invalid"],
    ]);
  });

  it("shows the import's fetches as one batch in the jobs summary", async () => {
    const { owner, readyImport, container } = await setUp();
    const id = await readyImport();
    await owner.post(`/api/imports/${id}/start`, {});
    await container.jobs.runDue();

    const summary = JobsSummary.parse(await (await owner.get("/api/jobs/summary")).json());
    const active = await (await owner.get("/api/jobs?status=active")).json();
    const batch = JobListResponse.parse(
      await (await owner.get(`/api/jobs?status=active&batchId=${id}`)).json(),
    );

    expect(summary.batches).toEqual([
      { id, kind: "import", title: "bookmarks.html", total: 2, active: 2, done: 0, failed: 0 },
    ]);
    expect(active).toMatchObject({ jobs: [] });
    expect(batch.jobs).toHaveLength(2);
  });

  it("answers 409 when an import that is not ready is started", async () => {
    const { owner, readyImport, container } = await setUp();
    const id = await readyImport();
    await owner.post(`/api/imports/${id}/start`, {});
    await container.jobs.runDue();

    const again = await owner.post(`/api/imports/${id}/start`, {});

    expect(again.status).toBe(409);
    expect(await again.json()).toMatchObject({ error: { code: "import_not_ready" } });
  });

  it("cancels an import in the preview", async () => {
    const { owner, readyImport } = await setUp();
    const id = await readyImport();

    const res = await owner.post(`/api/imports/${id}/cancel`, {});

    expect(ImportSummary.parse(await res.json()).status).toBe("cancelled");
  });

  it("moves the created items to the trash", async () => {
    const { owner, readyImport, container } = await setUp();
    const id = await readyImport();
    await owner.post(`/api/imports/${id}/start`, { fetch: false });
    await container.jobs.runDue();

    const res = await owner.post(`/api/imports/${id}/trash-items`, {});

    expect(await res.json()).toEqual({ trashed: 2 });
  });

  it("answers 404 for an unknown import", async () => {
    const { owner } = await setUp();

    expect((await owner.get("/api/imports/nope")).status).toBe(404);
  });
});
