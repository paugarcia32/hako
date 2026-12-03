import { createJobRunner } from "@hako/jobs";
import { pino } from "pino";
import { describe, expect, it } from "vitest";
import { fetchItemJobType } from "../ingestion/fetch-item-job.js";
import { createItemService } from "../items/item-service.js";
import { createProjectService } from "../projects/project-service.js";
import { createTestRuntime, keyActor, testJobContext, user } from "../testing/index.js";
import { createTrashService } from "../trash/trash-service.js";
import { createCleanupImportsHandler } from "./cleanup-imports-handler.js";
import { createImportService } from "./import-service.js";
import type { ImportFileStore } from "./models/import-file-store.js";
import { createReadImportHandler } from "./read-import-handler.js";
import { createRunImportHandler } from "./run-import-handler.js";

const bookmarks = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<TITLE>Bookmarks</TITLE>
<DL><p>
    <DT><A HREF="https://example.com/root" ADD_DATE="1700000000">Root link</A>
    <DT><H3>Reading</H3>
    <DL><p>
        <DT><A HREF="https://example.com/read" ADD_DATE="1700000100" TAGS="web,css" TOREAD="1">To read</A>
        <DD>My note
        <DT><H3>Deep</H3>
        <DL><p>
            <DT><A HREF="https://example.com/deep" ADD_DATE="1700000200">Deep link</A>
        </DL><p>
    </DL><p>
    <DT><A HREF="https://example.com/existing?utm_source=x">Already saved</A>
    <DT><A HREF="https://example.com/trashed">In the trash</A>
    <DT><A HREF="https://example.com/root">Root again</A>
    <DT><A HREF="ftp://example.com/file">Not http</A>
</DL><p>
`;

function memoryFiles(): ImportFileStore & { files: Map<string, Uint8Array> } {
  const files = new Map<string, Uint8Array>();
  return {
    files,
    async write(id, bytes) {
      files.set(id, bytes);
    },
    async read(id) {
      return files.get(id);
    },
    async remove(id) {
      files.delete(id);
    },
    async list() {
      return [...files.keys()].map((name) => ({ name, modifiedAt: new Date(0) }));
    },
  };
}

function setUp() {
  const runtime = createTestRuntime();
  const { store } = runtime;
  const runner = createJobRunner({
    stores: runtime.stores,
    log: pino({ level: "silent" }),
    now: runtime.now,
    newId: runtime.newId,
    concurrency: 1,
  });
  const files = memoryFiles();
  const deps = {
    ...runtime,
    enqueue: runner.enqueueFor(runtime.userId),
    files,
    maxFileBytes: 1024 * 1024,
  };
  runner.register("read_import", createReadImportHandler(deps));
  const runImport = createRunImportHandler(deps);
  runner.register("run_import", runImport);
  const cleanup = createCleanupImportsHandler(deps);
  const trash = createTrashService({ ...runtime, enqueue: runner.enqueueFor(runtime.userId) });
  const imports = createImportService({ ...deps, trash });
  const items = createItemService({ ...runtime, enqueue: runner.enqueueFor(runtime.userId) });
  const projects = createProjectService({ ...runtime, enqueue: runner.enqueueFor(runtime.userId) });

  async function readFile(text = bookmarks, filename = "bookmarks.html", actor = user) {
    const uploaded = await imports.upload(actor, {
      bytes: new TextEncoder().encode(text),
      filename,
    });
    await runner.runDue();
    return uploaded.record.id;
  }

  function seedExistingAndTrashed() {
    const existing = items.create(user, { url: "https://example.com/existing" }).item;
    const trashed = items.create(user, { url: "https://example.com/trashed" }).item;
    trash.trash(user, [trashed.id]);
    return { existing, trashed };
  }

  function itemByUrl(url: string) {
    const found = store.items.findByNormalizedUrl(url);
    if (!found) throw new Error(`no item for ${url}`);
    return found;
  }

  return {
    ...runtime,
    runner,
    runImport,
    files,
    imports,
    items,
    projects,
    trash,
    readFile,
    cleanUp: () => cleanup.run({}, testJobContext().ctx),
    seedExistingAndTrashed,
    itemByUrl,
  };
}

const defaults = {
  duplicates: "skip",
  folders: "projects",
  defaultStatus: "inbox",
  fetch: true,
} as const;

describe("reading an import", () => {
  it("counts what the file has against the library before creating anything", async () => {
    const { imports, readFile, seedExistingAndTrashed, store } = setUp();
    seedExistingAndTrashed();

    const id = await readFile();
    const detail = imports.get(id);

    expect(detail.record.status).toBe("ready");
    expect(detail.record.preview?.counts).toEqual({
      total: 7,
      new: 3,
      existing: 1,
      trashed: 1,
      invalid: 1,
      duplicateInFile: 1,
    });
    expect(detail.folders).toEqual([
      {
        name: "Reading",
        count: 2,
        children: [{ name: "Deep", count: 1, children: [] }],
      },
    ]);
    expect(detail.sample).toHaveLength(7);
    expect(store.items.findByNormalizedUrl("https://example.com/root")).toBeUndefined();
  });

  it("marks a folder that matches a live project", async () => {
    const { imports, readFile, projects } = setUp();
    projects.create(user, { name: "reading" });

    const id = await readFile();

    expect(imports.get(id).folders[0]?.existingProject).toBe(true);
  });

  it("refuses a file that is not a bookmarks export", async () => {
    const { imports } = setUp();

    await expect(
      imports.upload(user, { bytes: new TextEncoder().encode("hello"), filename: "notes.txt" }),
    ).rejects.toMatchObject({ code: "import_unrecognized" });
  });

  it("fails an import whose file has no links and removes the file", async () => {
    const { imports, readFile, files } = setUp();

    const id = await readFile("url,title\n", "empty.csv");

    expect(imports.get(id).record).toMatchObject({ status: "failed", errorCode: "import_empty" });
    expect(files.files.size).toBe(0);
  });
});

describe("running an import", () => {
  it("creates the new links with the file's dates, state, folders and note", async () => {
    const { imports, readFile, runner, itemByUrl, store, files } = setUp();
    const id = await readFile();

    imports.start(user, id, defaults);
    await runner.runDue();

    const root = itemByUrl("https://example.com/root");
    const read = itemByUrl("https://example.com/read");
    const deep = itemByUrl("https://example.com/deep");
    expect(root).toMatchObject({ title: "Root link", createdAt: new Date(1700000000 * 1000) });
    expect(root.project).toBeUndefined();
    expect(read).toMatchObject({ title: "To read", status: "inbox" });
    expect(read.project?.name).toBe("Reading");
    expect(read.tags.sort()).toEqual(["css", "web"]);
    expect(store.notes.findUserNote(read.id)?.bodyMd).toBe("My note");
    expect(deep.project?.name).toBe("Reading");
    expect(deep.tags).toEqual(["Deep"]);
    expect(imports.get(id).record.status).toBe("done");
    expect(files.files.size).toBe(0);
  });

  it("reports how long reading took", async () => {
    const { imports, readFile } = setUp();
    const id = await readFile();
    expect(imports.get(id)).toMatchObject({ readStartedAt: expect.any(Date) });
    expect(imports.get(id).readFinishedAt).toBeInstanceOf(Date);
  });

  it("queues the fetches with low priority in the import's batch", async () => {
    const { imports, readFile, runner, store, now } = setUp();
    const id = await readFile();

    imports.start(user, id, defaults);
    await runner.runDue();

    const fetches = store.jobs.list({
      types: [fetchItemJobType],
      group: "active",
      batchId: id,
      limit: 10,
      now: now(),
    }).jobs;
    expect(fetches).toHaveLength(5);
    expect(fetches.every((job) => job.priority === -1 && job.batchId === id)).toBe(true);
    expect(imports.get(id).fetch).toEqual({ total: 5, active: 5, done: 0, failed: 0 });
  });

  it("skips URLs already in Hako and restores the trashed ones", async () => {
    const { imports, readFile, runner, seedExistingAndTrashed, store } = setUp();
    const { existing, trashed } = seedExistingAndTrashed();
    const id = await readFile();

    imports.start(user, id, defaults);
    await runner.runDue();

    expect(imports.get(id).results).toMatchObject({
      created: 3,
      skipped: 2,
      restored: 1,
      invalid: 1,
      merged: 0,
      pending: 0,
    });
    expect(store.items.findById(existing.id)?.tags).toEqual([]);
    expect(store.items.findById(trashed.id)).toBeDefined();
  });

  it("merges into an existing item: tags added, project and note only when it has none", async () => {
    const { imports, readFile, runner, items, projects, itemByUrl, store } = setUp();
    const mine = projects.create(user, { name: "Mine" });
    const item = items.create(user, {
      url: "https://example.com/read",
      projectId: mine.id,
      tags: ["kept"],
    }).item;
    const id = await readFile();

    imports.start(user, id, { ...defaults, duplicates: "merge" });
    await runner.runDue();

    const merged = itemByUrl("https://example.com/read");
    expect(merged.id).toBe(item.id);
    expect(merged.project?.name).toBe("Mine");
    expect(merged.tags.sort()).toEqual(["css", "kept", "web"]);
    expect(store.notes.findUserNote(item.id)?.bodyMd).toBe("My note");
  });

  it("puts every item in the chosen project, folders as tags, with the extra tag", async () => {
    const { imports, readFile, runner, projects, itemByUrl } = setUp();
    const target = projects.create(user, { name: "Inbox import" });
    const id = await readFile();

    imports.start(user, id, { ...defaults, projectId: target.id, extraTag: "from-chrome" });
    await runner.runDue();

    const deep = itemByUrl("https://example.com/deep");
    expect(deep.project?.id).toBe(target.id);
    expect(deep.tags.sort()).toEqual(["Deep", "Reading", "from-chrome"]);
  });

  it("ignores folders and uses the default status for entries without one", async () => {
    const { imports, readFile, runner, itemByUrl } = setUp();
    const id = await readFile();

    imports.start(user, id, { ...defaults, folders: "ignore", defaultStatus: "archived" });
    await runner.runDue();

    expect(itemByUrl("https://example.com/deep")).toMatchObject({ status: "archived", tags: [] });
    expect(itemByUrl("https://example.com/deep").project).toBeUndefined();
    expect(itemByUrl("https://example.com/read").status).toBe("inbox");
  });

  it("keeps the items as links when fetching is off", async () => {
    const { imports, readFile, runner, itemByUrl } = setUp();
    const id = await readFile();

    imports.start(user, id, { ...defaults, fetch: false });
    await runner.runDue();

    expect(itemByUrl("https://example.com/root").fetchStatus).toBe("skipped");
    expect(imports.get(id).fetch).toBeUndefined();
  });

  it("records the whole import as one operation that is not undone as a whole", async () => {
    const { imports, readFile, runner, store } = setUp();
    const id = await readFile();

    imports.start(user, id, defaults);
    await runner.runDue();

    const operationId = imports.get(id).record.operationId ?? "";
    const actions = store.activity.list().filter((row) => row.operationId === operationId);
    expect(actions.map((row) => row.action)).toContain("import.completed");
    expect(actions.filter((row) => row.action === "item.created")).toEqual([]);
    expect(store.operations.findById(operationId)?.label ?? "").toMatch(/Imported 5 items/);
  });

  it("goes on from the first pending entry after a restart", async () => {
    const { imports, readFile, runner, store } = setUp();
    const id = await readFile();
    const [first] = store.imports.listEntries({ importId: id, limit: 1 });
    store.imports.setEntryResult(first?.id ?? "", { outcome: "created", itemId: "elsewhere" });

    imports.start(user, id, defaults);
    await runner.runDue();

    expect(store.items.findByNormalizedUrl("https://example.com/root")).toBeUndefined();
    expect(imports.get(id).results?.created).toBe(5);
  });

  it("creates tags as suggestions when an API key imports", async () => {
    const { imports, readFile, runner, store } = setUp();
    const id = await readFile(bookmarks, "bookmarks.html", keyActor("add"));

    imports.start(keyActor("add"), id, defaults);
    await runner.runDue();

    expect(store.tags.findByNames(["web"])[0]?.status).toBe("suggested");
  });

  it("refuses to start an import that is not ready", async () => {
    const { imports, readFile, runner } = setUp();
    const id = await readFile();
    imports.start(user, id, defaults);
    await runner.runDue();

    expect(() => imports.start(user, id, defaults)).toThrow(
      expect.objectContaining({ code: "import_not_ready" }),
    );
  });
});

describe("cancelling and taking back an import", () => {
  it("cancels an import in the preview and frees its file", async () => {
    const { imports, readFile, files } = setUp();
    const id = await readFile();

    const cancelled = await imports.cancel(user, id);

    expect(cancelled.record.status).toBe("cancelled");
    expect(files.files.size).toBe(0);
    await expect(imports.cancel(user, id)).rejects.toMatchObject({ code: "import_finished" });
  });

  it("stops a running import between chunks when it is cancelled", async () => {
    const { imports, readFile, runImport, store } = setUp();
    const urls = Array.from({ length: 250 }, (_, i) => `https://example.com/many-${i}`);
    const id = await readFile(urls.join("\n"), "links.txt");
    imports.start(user, id, defaults);

    const running = runImport.run({ importId: id }, testJobContext().ctx);
    await new Promise((resolve) => setImmediate(resolve));
    await imports.cancel(user, id);
    await running;

    expect(store.imports.countOutcomes(id).pending).toBe(50);
    expect(imports.get(id).record.status).toBe("cancelled");
  });

  it("moves only the items it created, and still live, to the trash", async () => {
    const { imports, readFile, runner, seedExistingAndTrashed, itemByUrl, trash } = setUp();
    const { existing } = seedExistingAndTrashed();
    const id = await readFile();
    imports.start(user, id, defaults);
    await runner.runDue();
    trash.trash(user, [itemByUrl("https://example.com/deep").id]);

    expect(imports.trashItems(user, id)).toEqual({ trashed: 2 });
    expect(itemByUrl("https://example.com/existing").id).toBe(existing.id);
  });
});

const pinboardExport = JSON.stringify([
  {
    href: "https://example.com/pin-one",
    description: "Pin one",
    extended: "A note",
    tags: "web  css",
    time: "2023-11-14T22:13:20Z",
    toread: "yes",
    shared: "no",
  },
  {
    href: "https://example.com/pin-two",
    description: "Pin two",
    extended: "",
    tags: "",
    time: "2023-11-15T10:00:00Z",
    toread: "no",
    shared: "yes",
  },
]);

const urlList = `# my links

https://example.com/list-one
https://example.com/list-two
not a url
`;

describe("import files", () => {
  it("removes the upload when its row cannot be saved", async () => {
    const { imports, files, db } = setUp();
    db.$client.exec(
      "CREATE TRIGGER fail_import BEFORE INSERT ON imports BEGIN SELECT RAISE(ABORT, 'boom'); END",
    );

    await expect(
      imports.upload(user, { bytes: new TextEncoder().encode(bookmarks), filename: "b.html" }),
    ).rejects.toThrow("boom");
    expect(files.files.size).toBe(0);
  });

  it("sweeps the files of finished or unknown imports and keeps the open ones", async () => {
    const { imports, readFile, files, runner, cleanUp } = setUp();
    const open = await readFile();
    const done = await readFile();
    await imports.start(user, done, defaults);
    await runner.runDue();
    files.files.set(done, new Uint8Array([1]));
    files.files.set("never-inserted", new Uint8Array([1]));

    await cleanUp();

    expect([...files.files.keys()]).toEqual([open]);
  });
});

describe("importing a Pinboard export or a list of URLs", () => {
  it("reads a Pinboard file and creates its links with tags, notes and dates", async () => {
    const { imports, readFile, runner, itemByUrl, store } = setUp();

    const id = await readFile(pinboardExport, "pinboard_export.json");
    expect(imports.get(id).record).toMatchObject({ format: "pinboard", status: "ready" });
    expect(imports.get(id).record.preview?.counts).toMatchObject({ total: 2, new: 2, invalid: 0 });
    expect(imports.get(id).folders).toEqual([]);

    imports.start(user, id, { ...defaults, defaultStatus: "archived" });
    await runner.runDue();

    const one = itemByUrl("https://example.com/pin-one");
    const two = itemByUrl("https://example.com/pin-two");
    expect(one).toMatchObject({
      title: "Pin one",
      status: "inbox",
      createdAt: new Date("2023-11-14T22:13:20Z"),
    });
    expect(one.tags.sort()).toEqual(["css", "web"]);
    expect(store.notes.findUserNote(one.id)?.bodyMd).toBe("A note");
    expect(two.status).toBe("archived");
    expect(store.notes.findUserNote(two.id)).toBeUndefined();
  });

  it("reads a list of URLs, counting the lines that are not URLs as invalid", async () => {
    const { imports, readFile, runner, itemByUrl } = setUp();

    const id = await readFile(urlList, "links.txt");
    expect(imports.get(id).record).toMatchObject({ format: "urls", status: "ready" });
    expect(imports.get(id).record.preview?.counts).toMatchObject({ total: 3, new: 2, invalid: 1 });

    imports.start(user, id, defaults);
    await runner.runDue();

    expect(itemByUrl("https://example.com/list-one")).toMatchObject({ status: "inbox", tags: [] });
    expect(imports.get(id).results).toMatchObject({ created: 2, invalid: 1 });
  });

  it("applies the upload size limit to both formats", async () => {
    const { imports } = setUp();
    const big = `https://example.com/${"a".repeat(1024 * 1024)}`;

    await expect(
      imports.upload(user, { bytes: new TextEncoder().encode(big), filename: "big.txt" }),
    ).rejects.toMatchObject({ code: "file_too_large" });
  });
});

describe("searching by import", () => {
  it("lists the live items an import created, combined with other filters", async () => {
    const { imports, readFile, runner, itemByUrl, items, store } = setUp();
    const first = await readFile(urlList, "links.txt");
    imports.start(user, first, defaults);
    await runner.runDue();
    const second = await readFile(pinboardExport, "pinboard_export.json");
    imports.start(user, second, defaults);
    await runner.runDue();
    const ids = (q: string) =>
      items
        .list({ q })
        .items.map((i) => i.id)
        .sort();
    const listOne = itemByUrl("https://example.com/list-one").id;
    const listTwo = itemByUrl("https://example.com/list-two").id;
    store.items.setFetchStatus(listTwo, "failed", "fetch_http_4xx");

    expect(ids(`import:${first}`)).toEqual([listOne, listTwo].sort());
    expect(ids(`import:${first} is:failed`)).toEqual([listTwo]);
    expect(ids(`import:${first} -is:failed`)).toEqual([listOne]);
    expect(ids(`import:${second} tag:web`)).toEqual([itemByUrl("https://example.com/pin-one").id]);
    expect(ids(`-import:${first} -import:${second}`)).toEqual([]);
  });

  it("leaves out items that were trashed and matches nothing for an unknown import", async () => {
    const { imports, readFile, runner, itemByUrl, items, trash } = setUp();
    const id = await readFile(urlList, "links.txt");
    imports.start(user, id, defaults);
    await runner.runDue();
    const listTwo = itemByUrl("https://example.com/list-two").id;
    trash.trash(user, [itemByUrl("https://example.com/list-one").id]);

    expect(items.list({ q: `import:${id}` }).items.map((i) => i.id)).toEqual([listTwo]);
    expect(items.list({ q: "import:nope" }).items).toEqual([]);
    expect(items.list({ q: "-import:nope" }).items.map((i) => i.id)).toEqual([listTwo]);
  });
});
