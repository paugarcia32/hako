import { ApiKeyListResponse } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import {
  createTestApiKey,
  createTestContainer,
  signUpOwner,
  testBaseUrl,
} from "../testing/index.js";

const json = { "Content-Type": "application/json", Origin: testBaseUrl };

describe("/api/api-keys", () => {
  it("creates a key, shows the secret once and lists it without the secret", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);

    const created = await createTestApiKey(app, cookie, "add");
    expect(created).toMatchObject({ name: "add key", level: "add" });
    expect(created.key).toMatch(/^hako_/);

    const res = await app.request("/api/api-keys", { headers: { Cookie: cookie } });
    const { apiKeys } = ApiKeyListResponse.parse(await res.json());
    expect(apiKeys).toEqual([
      expect.objectContaining({ id: created.id, name: "add key", level: "add" }),
    ]);
    expect(JSON.stringify(apiKeys)).not.toContain(created.key);
  });

  it("revokes a key so it stops working", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    const { id, key } = await createTestApiKey(app, cookie, "read");

    const revoke = await app.request(`/api/api-keys/${id}`, {
      method: "DELETE",
      headers: { Cookie: cookie, Origin: testBaseUrl },
    });
    expect(revoke.status).toBe(204);

    const res = await app.request("/api/api-keys", {
      headers: { Authorization: `Bearer ${key}` },
    });
    expect(res.status).toBe(401);
  });

  it("keeps a revoked key in the list with its revocation time", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    const active = await createTestApiKey(app, cookie, "add");
    const revoked = await createTestApiKey(app, cookie, "read");

    await app.request(`/api/api-keys/${revoked.id}`, {
      method: "DELETE",
      headers: { Cookie: cookie, Origin: testBaseUrl },
    });

    const res = await app.request("/api/api-keys", { headers: { Cookie: cookie } });
    const { apiKeys } = ApiKeyListResponse.parse(await res.json());
    expect(apiKeys.find((key) => key.id === active.id)?.revokedAt).toBeUndefined();
    const listed = apiKeys.find((key) => key.id === revoked.id);
    expect(listed?.revokedAt).toBeDefined();
    expect(Date.now() - new Date(listed?.revokedAt ?? 0).getTime()).toBeLessThan(60_000);
  });

  it("revoking an already revoked key keeps the first revocation time", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    const { id } = await createTestApiKey(app, cookie, "read");
    const revoke = () =>
      app.request(`/api/api-keys/${id}`, {
        method: "DELETE",
        headers: { Cookie: cookie, Origin: testBaseUrl },
      });
    const revokedAt = async () => {
      const res = await app.request("/api/api-keys", { headers: { Cookie: cookie } });
      return ApiKeyListResponse.parse(await res.json()).apiKeys[0]?.revokedAt;
    };

    expect((await revoke()).status).toBe(204);
    const first = await revokedAt();
    expect((await revoke()).status).toBe(204);

    expect(first).toBeDefined();
    expect(await revokedAt()).toBe(first);
  });

  it("does not allow changing a revoked key", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    const { id } = await createTestApiKey(app, cookie, "reorganize");
    await app.request(`/api/api-keys/${id}`, {
      method: "DELETE",
      headers: { Cookie: cookie, Origin: testBaseUrl },
    });

    const res = await app.request(`/api/api-keys/${id}`, {
      method: "PATCH",
      headers: { ...json, Cookie: cookie },
      body: JSON.stringify({ canDelete: true }),
    });

    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ error: { code: "api_key_revoked" } });
  });

  it("returns 404 when revoking an unknown key", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);

    const res = await app.request("/api/api-keys/missing", {
      method: "DELETE",
      headers: { Cookie: cookie, Origin: testBaseUrl },
    });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ error: { code: "api_key_not_found" } });
  });

  it("rejects an invalid level", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);

    const res = await app.request("/api/api-keys", {
      method: "POST",
      headers: { ...json, Cookie: cookie },
      body: JSON.stringify({ name: "cli", level: "admin" }),
    });

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: { code: "invalid_input" } });
  });

  it("cannot be managed with an API key, even a reorganize one", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    const { key } = await createTestApiKey(app, cookie, "reorganize");

    const res = await app.request("/api/api-keys", {
      method: "POST",
      headers: { ...json, Authorization: `Bearer ${key}` },
      body: JSON.stringify({ name: "escalated", level: "reorganize" }),
    });

    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ error: { code: "session_required" } });
  });

  it("logs creation and revocation without the key", async () => {
    const { app, logs } = createTestContainer({ captureLogs: true });
    const { cookie } = await signUpOwner(app);
    const { id, key } = await createTestApiKey(app, cookie, "read");
    await app.request(`/api/api-keys/${id}`, {
      method: "DELETE",
      headers: { Cookie: cookie, Origin: testBaseUrl },
    });

    expect(logs.find((l) => l.msg === "api key created")).toMatchObject({ apiKeyId: id });
    expect(logs.find((l) => l.msg === "api key revoked")).toMatchObject({ apiKeyId: id });
    expect(JSON.stringify(logs)).not.toContain(key);
  });
});
