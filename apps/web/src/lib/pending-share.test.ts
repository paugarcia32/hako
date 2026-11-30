import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { takePendingShare } from "./pending-share.js";

const origin = "https://hako.example";
const workerSource = readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8");

class MemoryCache {
  readonly entries = new Map<string, Response>();

  async put(url: URL | string, response: Response) {
    this.entries.set(String(url), response);
  }

  async match(url: string) {
    return this.entries.get(url)?.clone();
  }

  async delete(url: string) {
    return this.entries.delete(url);
  }
}

class MemoryCacheStorage {
  readonly caches = new Map<string, MemoryCache>();

  async open(name: string) {
    const cache = this.caches.get(name) ?? new MemoryCache();
    this.caches.set(name, cache);
    return cache;
  }
}

function startWorker() {
  const cacheStorage = new MemoryCacheStorage();
  const fetchHandlers: ((event: unknown) => void)[] = [];
  const self = {
    location: new URL(origin),
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve() },
    addEventListener(type: string, handler: (event: unknown) => void) {
      if (type === "fetch") fetchHandlers.push(handler);
    },
  };
  runInNewContext(workerSource, { self, caches: cacheStorage, crypto, Response, URL });

  async function fetch(request: Request): Promise<Response | undefined> {
    let response: Promise<Response> | undefined;
    const event = {
      request,
      respondWith: (answer: Promise<Response>) => {
        response = answer;
      },
    };
    for (const handler of fetchHandlers) handler(event);
    return response;
  }

  return { cacheStorage, fetch };
}

function shareForm() {
  const form = new FormData();
  form.set("title", "Paper");
  form.set("text", "Worth reading");
  form.set("url", "");
  form.append("files", new File(["%PDF-1.7"], "paper.pdf", { type: "application/pdf" }));
  form.append("files", new File(["png"], "photo.png", { type: "image/png" }));
  return form;
}

function pendingKey(response: Response): string {
  const location = new URL(response.headers.get("Location") ?? "", origin);
  expect(location.pathname).toBe("/share");
  return location.searchParams.get("pending") ?? "";
}

describe("sharing files through the service worker", () => {
  it("keeps a shared form and redirects to /share, which reads it once", async () => {
    const worker = startWorker();

    const response = await worker.fetch(
      new Request(`${origin}/share`, { method: "POST", body: shareForm() }),
    );

    expect(response?.status).toBe(303);
    const key = pendingKey(response as Response);
    expect(key).toMatch(/^[0-9a-f-]{36}$/);

    const shared = await takePendingShare(worker.cacheStorage, origin, key);
    expect(shared).toMatchObject({ title: "Paper", text: "Worth reading", url: "" });
    expect(shared?.files.map((file) => [file.name, file.type])).toEqual([
      ["paper.pdf", "application/pdf"],
      ["photo.png", "image/png"],
    ]);
    expect(await shared?.files[0]?.text()).toBe("%PDF-1.7");

    expect(await takePendingShare(worker.cacheStorage, origin, key)).toBeUndefined();
  });

  it("keeps a share without files", async () => {
    const worker = startWorker();
    const form = new FormData();
    form.set("text", "Look https://example.com/a");

    const response = await worker.fetch(
      new Request(`${origin}/share`, { method: "POST", body: form }),
    );
    const shared = await takePendingShare(
      worker.cacheStorage,
      origin,
      pendingKey(response as Response),
    );

    expect(shared).toEqual({
      title: undefined,
      text: "Look https://example.com/a",
      url: undefined,
      files: [],
    });
  });

  it.each([
    ["GET", `${origin}/share?url=https://example.com`],
    ["POST", `${origin}/api/items`],
    ["POST", "https://elsewhere.example/share"],
  ])("leaves %s %s to the network", async (method, url) => {
    const worker = startWorker();

    const response = await worker.fetch(
      new Request(url, { method, ...(method === "POST" && { body: "{}" }) }),
    );

    expect(response).toBeUndefined();
  });

  it("finds nothing for an unknown key", async () => {
    const { cacheStorage } = startWorker();

    expect(
      await takePendingShare(cacheStorage, origin, "6f1c1b7e-0000-4000-8000-000000000000"),
    ).toBeUndefined();
  });
});
