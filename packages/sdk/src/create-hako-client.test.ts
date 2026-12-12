import type { ItemSummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { createHakoClient } from "./create-hako-client.js";
import { HakoApiError } from "./hako-api-error.js";
import { HakoNetworkError } from "./hako-network-error.js";
import { fakeFetch, jsonResponse } from "./testing/fake-fetch.js";

const health = { status: "ok", version: "1.2.3", maxFileMb: 50 };
const bearer = { kind: "bearer", apiKey: "hako_secret" } as const;

const item: ItemSummary = {
  id: "item-1",
  url: "https://example.com/",
  title: "example.com",
  untitled: true,
  type: "link",
  status: "inbox",
  tags: [],
  suggestedTags: [],
  createdBy: "extension",
  fetchStatus: "pending",
  createdAt: "2026-11-18T10:00:00.000Z",
  updatedAt: "2026-11-18T10:00:00.000Z",
};

describe("createHakoClient", () => {
  describe("base URL", () => {
    it.each([
      ["https://hako.example.com", "https://hako.example.com/api/health"],
      ["https://hako.example.com/", "https://hako.example.com/api/health"],
      ["https://example.com/hako//", "https://example.com/hako/api/health"],
    ])("joins %s with the API path", async (baseUrl, expected) => {
      const { fetch, requests } = fakeFetch(() => jsonResponse(health));

      await createHakoClient({ baseUrl, auth: bearer, fetch }).health();

      expect(requests[0]?.url).toBe(expected);
    });

    it("encodes ids in paths and builds the item list query", async () => {
      const { fetch, requests } = fakeFetch(() => jsonResponse({ items: [] }));
      const hako = createHakoClient({ baseUrl: "http://h", auth: bearer, fetch });

      await hako.items.list({ q: "a b", status: "inbox", tag: undefined, project: "" });
      await hako.items.delete("a/b").catch(() => undefined);

      expect(requests.map((r) => r.url)).toEqual([
        "http://h/api/items?q=a+b&status=inbox",
        "http://h/api/items/a%2Fb",
      ]);
    });
  });

  describe("smart views", () => {
    it("reorders with PUT and builds the item query with sort and groupBy", async () => {
      const { fetch, requests } = fakeFetch(() => jsonResponse({ smartViews: [], items: [] }));
      const hako = createHakoClient({ baseUrl: "http://h", auth: bearer, fetch });

      await hako.smartViews.reorder(["b", "a"]);
      await hako.items.list({ q: "tag:rust,go", sort: "title", groupBy: "project" });

      expect(requests[0]?.method).toBe("PUT");
      expect(requests[0]?.url).toBe("http://h/api/smart-views/order");
      expect(await requests[0]?.json()).toEqual({ ids: ["b", "a"] });
      expect(requests[1]?.url).toBe(
        "http://h/api/items?q=tag%3Arust%2Cgo&sort=title&groupBy=project",
      );
    });
  });

  describe("jobs", () => {
    it("builds the job list query and posts retry-failed with its type", async () => {
      const { fetch, requests } = fakeFetch(() => jsonResponse({ jobs: [], retried: 0 }));
      const hako = createHakoClient({ baseUrl: "http://h", auth: bearer, fetch });

      await hako.jobs.list({ status: "failed", type: "fetch_item", itemId: "i/1" });
      await hako.jobs.retryFailed("fetch_item");

      expect(requests[0]?.url).toBe("http://h/api/jobs?status=failed&type=fetch_item&itemId=i%2F1");
      expect(requests[1]?.method).toBe("POST");
      expect(requests[1]?.url).toBe("http://h/api/jobs/retry-failed");
      expect(await requests[1]?.json()).toEqual({ type: "fetch_item" });
    });
  });

  describe("operations", () => {
    it("hands a mutation's operation to onOperation, with its label decoded", async () => {
      const { fetch } = fakeFetch(
        () =>
          new Response(JSON.stringify(item), {
            headers: {
              "Content-Type": "application/json",
              "Hako-Operation-Id": "op-1",
              "Hako-Operation-Label": encodeURIComponent("Archived “a”"),
            },
          }),
      );
      const hako = createHakoClient({ baseUrl: "http://h", auth: bearer, fetch });
      const seen: unknown[] = [];

      await hako.items.update(
        "item-1",
        { status: "archived" },
        { onOperation: (op) => seen.push(op) },
      );

      expect(seen).toEqual([{ id: "op-1", label: "Archived “a”" }]);
    });

    it("tells when saving a URL restored it from the trash", async () => {
      const { fetch } = fakeFetch(() => jsonResponse({ ...item, restoredFromTrash: true }));
      const hako = createHakoClient({ baseUrl: "http://h", auth: bearer, fetch });

      expect(await hako.items.save({ url: item.url ?? "" })).toEqual({
        item,
        created: false,
        restoredFromTrash: true,
      });
    });
  });

  describe("agents history", () => {
    const agent = { id: "k/1", name: "Claude", deleted: false, recentActions: 2 };
    const session = {
      id: "op-1",
      startedAt: "2026-11-18T10:00:00.000Z",
      endedAt: "2026-11-18T10:05:00.000Z",
      size: 1,
      position: 1,
    };
    const operation = {
      id: "op-1",
      label: "Saved a",
      kind: "save",
      createdAt: "2026-11-18T10:00:00.000Z",
      session,
      targets: [],
      targetCount: 0,
    };

    it("lists agents and pages their operations with an encoded key and cursor", async () => {
      const { fetch, requests } = fakeFetch((request) =>
        jsonResponse(
          request.url.endsWith("/api/agents")
            ? { agents: [agent] }
            : { agent, operations: [operation] },
        ),
      );
      const hako = createHakoClient({ baseUrl: "http://h", auth: bearer, fetch });

      expect(await hako.agents.list()).toEqual({ agents: [agent] });
      const page = await hako.agents.operations("k/1", "c 1");

      expect(page.operations).toEqual([operation]);
      expect(requests.map((r) => [r.method, r.url])).toEqual([
        ["GET", "http://h/api/agents"],
        ["GET", "http://h/api/agents/k%2F1/operations?cursor=c%201"],
      ]);
    });

    it("posts a session undo and gets an operation detail", async () => {
      const { fetch, requests } = fakeFetch((request) =>
        jsonResponse(
          request.method === "POST"
            ? { undone: ["op-1"], skipped: [] }
            : { agent, operation, changes: [], canUndo: true },
        ),
      );
      const hako = createHakoClient({ baseUrl: "http://h", auth: bearer, fetch });

      expect(await hako.agents.undoSession("k/1", "op/1")).toEqual({
        undone: ["op-1"],
        skipped: [],
      });
      expect((await hako.operations.get("op/1")).canUndo).toBe(true);

      expect(requests.map((r) => [r.method, r.url])).toEqual([
        ["POST", "http://h/api/agents/k%2F1/sessions/op%2F1/undo"],
        ["GET", "http://h/api/operations/op%2F1"],
      ]);
    });
  });

  describe("auth", () => {
    it("sends the key as a bearer token and omits cookies", async () => {
      const { fetch, requests } = fakeFetch(() => jsonResponse(health));

      await createHakoClient({ baseUrl: "http://h", auth: bearer, fetch }).health();

      expect(requests[0]?.headers.get("Authorization")).toBe("Bearer hako_secret");
      expect(requests[0]?.credentials).toBe("omit");
    });

    it("uses same-origin cookies and no Authorization header", async () => {
      const { fetch, requests } = fakeFetch(() => jsonResponse(health));

      await createHakoClient({ baseUrl: "http://h", auth: { kind: "cookie" }, fetch }).health();

      expect(requests[0]?.headers.get("Authorization")).toBeNull();
      expect(requests[0]?.credentials).toBe("same-origin");
    });

    it("sends JSON bodies with a content type", async () => {
      const { fetch, requests } = fakeFetch(() => jsonResponse(item));

      await createHakoClient({ baseUrl: "http://h", auth: bearer, fetch }).items.update("item-1", {
        status: "read",
      });

      expect(requests[0]?.method).toBe("PATCH");
      expect(requests[0]?.headers.get("Content-Type")).toBe("application/json");
      expect(await requests[0]?.json()).toEqual({ status: "read" });
    });
  });

  describe("account", () => {
    const cookie = { kind: "cookie" } as const;
    const session = {
      id: "s/1",
      device: { browser: "Firefox", os: "Windows" },
      createdAt: "2026-11-18T10:00:00.000Z",
      lastActiveAt: "2026-11-18T11:00:00.000Z",
      current: false,
    };

    it("asks for the single sign-on address without following it", async () => {
      const url = "https://id.example.com/authorize?state=1";
      const { fetch, requests } = fakeFetch(() => jsonResponse({ url, redirect: false }));
      const hako = createHakoClient({ baseUrl: "http://h", auth: cookie, fetch });

      expect(await hako.auth.oidcSignInUrl("http://h/all", "http://h/")).toBe(url);
      expect(await hako.account.oidcLinkUrl("secret", "http://h/settings/profile")).toBe(url);

      expect(requests.map((r) => r.url)).toEqual([
        "http://h/api/auth/sign-in/social",
        "http://h/api/auth/link-social",
      ]);
      expect(await requests[0]?.json()).toEqual({
        provider: "oidc",
        callbackURL: "http://h/all",
        errorCallbackURL: "http://h/",
        disableRedirect: true,
      });
      expect(await requests[1]?.json()).toMatchObject({ currentPassword: "secret" });
    });

    it("changes the password and the email through Better Auth's endpoints", async () => {
      const { fetch, requests } = fakeFetch(() => jsonResponse({ status: true }));
      const hako = createHakoClient({ baseUrl: "http://h", auth: cookie, fetch });

      await hako.account.changePassword({
        currentPassword: "old password",
        newPassword: "new password",
        revokeOtherSessions: true,
      });
      await hako.account.changeEmail({ newEmail: "a@b.co", currentPassword: "old password" });

      expect(requests.map((r) => `${r.method} ${r.url}`)).toEqual([
        "POST http://h/api/auth/change-password",
        "POST http://h/api/auth/change-email",
      ]);
      expect(await requests[0]?.json()).toEqual({
        currentPassword: "old password",
        newPassword: "new password",
        revokeOtherSessions: true,
      });
    });

    it("lists and revokes sessions", async () => {
      const { fetch, requests } = fakeFetch((request) =>
        request.method === "GET"
          ? jsonResponse({ sessions: [session] })
          : new Response(null, { status: 204 }),
      );
      const hako = createHakoClient({ baseUrl: "http://h", auth: cookie, fetch });

      expect(await hako.account.sessions.list()).toEqual([session]);
      await hako.account.sessions.revoke("s/1");
      await hako.account.sessions.revokeOthers();

      expect(requests.map((r) => `${r.method} ${r.url}`)).toEqual([
        "GET http://h/api/account/sessions",
        "DELETE http://h/api/account/sessions/s%2F1",
        "POST http://h/api/account/sessions/revoke-others",
      ]);
    });

    it("maps a wrong current password to its Better Auth code", async () => {
      const { fetch } = fakeFetch(() =>
        jsonResponse({ code: "INVALID_PASSWORD", message: "Invalid password" }, 400),
      );

      const err = await createHakoClient({ baseUrl: "http://h", auth: cookie, fetch })
        .account.changeEmail({ newEmail: "a@b.co", currentPassword: "wrong" })
        .catch((e: unknown) => e);

      expect(err).toMatchObject({ status: 400, code: "INVALID_PASSWORD" });
    });
  });

  describe("responses", () => {
    it("parses responses with the schemas", async () => {
      const { fetch } = fakeFetch(() =>
        jsonResponse({ kind: "apiKey", name: "ext", level: "add" }),
      );

      const me = await createHakoClient({ baseUrl: "http://h", auth: bearer, fetch }).me();

      expect(me).toEqual({ kind: "apiKey", name: "ext", level: "add" });
    });

    it("rejects a response that does not match the schema", async () => {
      const { fetch } = fakeFetch(() => new Response("<html></html>", { status: 200 }));

      const err = await createHakoClient({ baseUrl: "http://h", auth: bearer, fetch })
        .health()
        .catch((e: unknown) => e);

      expect(err).toBeInstanceOf(HakoApiError);
      expect(err).toMatchObject({ status: 200, code: "invalid_response" });
    });

    it.each([
      [201, true],
      [200, false],
    ])("reports created for a %i save", async (status, created) => {
      const { fetch, requests } = fakeFetch(() => jsonResponse(item, status));

      const result = await createHakoClient({
        baseUrl: "http://h",
        auth: bearer,
        fetch,
      }).items.save({ url: "https://example.com/" });

      expect(result).toEqual({ item, created, restoredFromTrash: false });
      expect(requests[0]?.method).toBe("POST");
    });
  });

  describe("errors", () => {
    async function errorFor(response: Response) {
      const { fetch } = fakeFetch(() => response);
      return createHakoClient({ baseUrl: "http://h", auth: bearer, fetch })
        .me()
        .catch((e: unknown) => e);
    }

    it("maps Hako's error body", async () => {
      const err = await errorFor(
        jsonResponse({ error: { code: "invalid_api_key", message: "Revoked" } }, 401),
      );

      expect(err).toBeInstanceOf(HakoApiError);
      expect(err).toMatchObject({ status: 401, code: "invalid_api_key", message: "Revoked" });
    });

    it("maps Better Auth's error body", async () => {
      const err = await errorFor(
        jsonResponse({ code: "INVALID_EMAIL", message: "Bad email" }, 400),
      );

      expect(err).toMatchObject({ status: 400, code: "INVALID_EMAIL", message: "Bad email" });
    });

    it("maps an unreadable error body to its status", async () => {
      const err = await errorFor(new Response("Bad gateway", { status: 502 }));

      expect(err).toMatchObject({ status: 502, code: undefined, message: "Server answered 502" });
    });

    it("wraps a failed connection in HakoNetworkError", async () => {
      const fetch: typeof globalThis.fetch = async () => {
        throw new TypeError("fetch failed");
      };

      const err = await createHakoClient({ baseUrl: "http://h", auth: bearer, fetch })
        .health()
        .catch((e: unknown) => e);

      expect(err).toBeInstanceOf(HakoNetworkError);
    });

    it("lets aborts through unchanged", async () => {
      const controller = new AbortController();
      controller.abort();
      const fetch: typeof globalThis.fetch = async (_input, init) => {
        init?.signal?.throwIfAborted();
        return jsonResponse(health);
      };

      const err = await createHakoClient({ baseUrl: "http://h", auth: bearer, fetch })
        .health(controller.signal)
        .catch((e: unknown) => e);

      expect(err).toMatchObject({ name: "AbortError" });
    });
  });

  describe("feeds OPML", () => {
    it("uploads the OPML file as multipart and downloads the export as text", async () => {
      const { fetch, requests } = fakeFetch((request) =>
        request.method === "GET"
          ? new Response("<opml/>", { headers: { "Content-Type": "text/x-opml" } })
          : jsonResponse({ added: 1, existing: 0, invalid: [] }),
      );
      const client = createHakoClient({ baseUrl: "https://hako.example.com", auth: bearer, fetch });

      const result = await client.feeds.importOpml(new Blob(["<opml/>"]), "mine.opml");
      const exported = await client.feeds.exportOpml();

      expect(result).toEqual({ added: 1, existing: 0, invalid: [] });
      expect(requests[0]?.headers.get("content-type")).toMatch(/^multipart\/form-data/);
      const file = (await requests[0]?.formData())?.get("file");
      expect(file instanceof File && file.name).toBe("mine.opml");
      expect(exported).toBe("<opml/>");
    });
  });

  describe("item images", () => {
    const detail = {
      ...item,
      editedFields: ["image"],
      image: { id: "a1", width: 800, height: 400 },
    };

    it("uploads a file as multipart, or sends an image URL as JSON", async () => {
      const { fetch, requests } = fakeFetch(() => jsonResponse(detail));
      const hako = createHakoClient({ baseUrl: "http://h", auth: bearer, fetch });

      await hako.items.setImage(
        "item-1",
        new Blob([new Uint8Array([1, 2])], { type: "image/png" }),
      );
      await hako.items.setImage("item-1", { url: "https://img.example/a.png" });

      const file = (await requests[0]?.formData())?.get("file");
      expect(requests.map((r) => [r.method, r.url])).toEqual([
        ["PUT", "http://h/api/items/item-1/image"],
        ["PUT", "http://h/api/items/item-1/image"],
      ]);
      expect(file instanceof Blob && file.size).toBe(2);
      expect(await requests[1]?.json()).toEqual({ url: "https://img.example/a.png" });
    });

    it("uploads a file through sendUpload and reports the bytes sent", async () => {
      const { fetch, requests } = fakeFetch(() => jsonResponse(detail));
      const sent: string[] = [];
      const hako = createHakoClient({
        baseUrl: "http://h",
        auth: bearer,
        fetch,
        sendUpload: async (url, init, onProgress) => {
          sent.push(`${init.method} ${url} ${init.headers.Authorization}`);
          onProgress(1, 2);
          onProgress(2, 2);
          return jsonResponse(detail, 201);
        },
      });
      const progress: number[][] = [];

      const saved = await hako.files.upload(
        new Blob([new Uint8Array([1, 2])]),
        { name: "a.pdf" },
        { onProgress: (loaded, total) => progress.push([loaded, total]) },
      );
      await hako.files.upload(new Blob([new Uint8Array([1])]), { name: "b.pdf" });

      expect(saved.id).toBe(detail.id);
      expect(sent).toEqual([`POST http://h/api/files Bearer ${bearer.apiKey}`]);
      expect(progress).toEqual([
        [1, 2],
        [2, 2],
      ]);
      expect(requests.map((r) => r.url)).toEqual(["http://h/api/files"]);
    });

    it("builds the URL of a stored image", () => {
      const hako = createHakoClient({ baseUrl: "http://h/hako/", auth: bearer });

      expect(hako.assetUrl("a/1", "card")).toBe("http://h/hako/api/assets/a%2F1/card");
    });
  });
});
