import { describe, expect, it } from "vitest";
import { createTestApiKey, createTestContainer, signUpOwner } from "../testing/index.js";
import { requireLevel } from "./require-level.js";

async function setUp() {
  const test = createTestContainer();
  test.app.get("/api/test/needs-add", requireLevel("add"), (c) => c.json({ ok: true }));
  const { cookie } = await signUpOwner(test.app);
  return { ...test, cookie };
}

const bearer = (key: string) => ({ Authorization: `Bearer ${key}` });

describe("protected routes", () => {
  it("return 401 without auth", async () => {
    const { app } = await setUp();

    const res = await app.request("/api/test/needs-add");

    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ error: { code: "unauthenticated" } });
  });

  it("return 403 with a read key when they need add", async () => {
    const { app, cookie } = await setUp();
    const { key } = await createTestApiKey(app, cookie, "read");

    const res = await app.request("/api/test/needs-add", { headers: bearer(key) });

    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ error: { code: "insufficient_level" } });
  });

  it.each(["add", "reorganize"] as const)("return 200 with a %s key", async (level) => {
    const { app, cookie } = await setUp();
    const { key } = await createTestApiKey(app, cookie, level);

    const res = await app.request("/api/test/needs-add", { headers: bearer(key) });

    expect(res.status).toBe(200);
  });

  it("return 200 with the web session", async () => {
    const { app, cookie } = await setUp();

    const res = await app.request("/api/test/needs-add", { headers: { Cookie: cookie } });

    expect(res.status).toBe(200);
  });

  it("reject an unknown API key", async () => {
    const { app } = await setUp();

    const res = await app.request("/api/test/needs-add", { headers: bearer("hako_nope") });

    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ error: { code: "invalid_api_key" } });
  });

  it("require auth for unknown API paths too", async () => {
    const { app } = await setUp();

    const res = await app.request("/api/nope");

    expect(res.status).toBe(401);
  });

  it("keep health and setup status public", async () => {
    const { app } = await setUp();

    expect((await app.request("/api/health")).status).toBe(200);
    expect((await app.request("/api/setup/status")).status).toBe(200);
  });

  it("log the actor kind on the request line", async () => {
    const test = createTestContainer({ captureLogs: true });
    test.app.get("/api/test/needs-add", requireLevel("add"), (c) => c.json({ ok: true }));
    const { cookie } = await signUpOwner(test.app);
    const { key } = await createTestApiKey(test.app, cookie, "add");

    await test.app.request("/api/test/needs-add", {
      headers: { ...bearer(key), "X-Request-Id": "req-key" },
    });

    expect(
      test.logs.find((l) => l.msg === "request completed" && l.requestId === "req-key"),
    ).toMatchObject({ actor: "apiKey", status: 200 });
    expect(JSON.stringify(test.logs)).not.toContain(key);
  });
});
