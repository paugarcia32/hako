import { describe, expect, it } from "vitest";
import { createTestContainer } from "../testing/index.js";

describe("GET /api/health", () => {
  it("returns ok and the server version", async () => {
    const { app, container } = createTestContainer();

    const res = await app.request("/api/health");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", version: container.version });
  });

  it("sets an X-Request-Id header, reusing the incoming one", async () => {
    const { app } = createTestContainer();

    const fresh = await app.request("/api/health");
    const reused = await app.request("/api/health", { headers: { "X-Request-Id": "abc-123" } });

    expect(fresh.headers.get("X-Request-Id")).toBeTruthy();
    expect(reused.headers.get("X-Request-Id")).toBe("abc-123");
  });
});
