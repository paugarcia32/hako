import { accessLevels } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { apiClient, createTestApiKey, createTestContainer, signUpOwner } from "../testing/index.js";

describe("GET /api/me", () => {
  it("describes a signed-in user", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);

    const res = await apiClient(app, cookie).get("/api/me");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ kind: "user" });
  });

  it.each(accessLevels)("describes a %s key with its name and level", async (level) => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    const { key } = await createTestApiKey(app, cookie, level);

    const res = await apiClient(app, key).get("/api/me");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ kind: "apiKey", name: `${level} key`, level });
  });

  it("rejects anonymous callers", async () => {
    const { app } = createTestContainer();

    const res = await app.request("/api/me");

    expect(res.status).toBe(401);
  });
});
