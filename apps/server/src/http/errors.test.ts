import {
  ConflictError,
  ExternalError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "@hako/core/errors";
import { describe, expect, it } from "vitest";
import { createTestContainer, signUpOwner } from "../testing/index.js";

describe("error handler", () => {
  it.each([
    [new ValidationError("invalid_input", "Invalid input", [{ path: ["url"] }]), 400],
    [new UnauthorizedError("unauthenticated", "Sign in first"), 401],
    [new ForbiddenError("forbidden", "Not allowed"), 403],
    [new NotFoundError("item_not_found", "Item not found"), 404],
    [new ConflictError("duplicate_name", "Name already used"), 409],
    [new ExternalError("fetch_failed", "Could not fetch the page"), 502],
  ])("maps %s to %i with the error JSON", async (error, status) => {
    const { app } = createTestContainer();
    app.get("/api/test/throw", () => {
      throw error;
    });
    const { cookie } = await signUpOwner(app);

    const res = await app.request("/api/test/throw", {
      headers: { Cookie: cookie, "X-Request-Id": "req-1" },
    });

    expect(res.status).toBe(status);
    const body = { code: error.code, message: error.message, requestId: "req-1" };
    expect(await res.json()).toEqual({
      error: error.details === undefined ? body : { ...body, details: error.details },
    });
  });

  it("logs a thrown NotFoundError with the request ID", async () => {
    const { app, logs } = createTestContainer({ captureLogs: true });
    app.get("/api/test/missing", () => {
      throw new NotFoundError("item_not_found", "Item not found");
    });
    const { cookie } = await signUpOwner(app);

    await app.request("/api/test/missing", {
      headers: { Cookie: cookie, "X-Request-Id": "req-42" },
    });

    const line = logs.find((l) => l.msg === "request rejected");
    expect(line).toMatchObject({ requestId: "req-42", code: "item_not_found", status: 404 });
    expect(line).not.toHaveProperty("err");
  });

  it("hides unexpected errors behind a 500 and logs them once with the stack", async () => {
    const { app, logs } = createTestContainer({ captureLogs: true });
    app.get("/api/test/bug", () => {
      throw new Error("SELECT secret FROM somewhere failed");
    });
    const { cookie } = await signUpOwner(app);

    const res = await app.request("/api/test/bug", {
      headers: { Cookie: cookie, "X-Request-Id": "req-500" },
    });

    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({
      error: { code: "internal_error", message: "Something went wrong", requestId: "req-500" },
    });
    const errors = logs.filter((l) => l.msg === "unhandled error");
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ requestId: "req-500", err: { stack: expect.any(String) } });
  });

  it("returns 404 with the error JSON for unknown routes once signed in", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);

    const res = await app.request("/api/nope", {
      headers: { Cookie: cookie, "X-Request-Id": "req-404" },
    });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      error: { code: "route_not_found", requestId: "req-404" },
    });
  });
});

describe("request logging", () => {
  it("writes one line per request and redacts secrets", async () => {
    const { app, logs, container } = createTestContainer({ captureLogs: true });
    container.log.info({ password: "hunter2", headers: { cookie: "sid=1" } }, "probe");

    await app.request("/api/health", { headers: { "X-Request-Id": "req-log" } });

    const requestLines = logs.filter((l) => l.msg === "request completed");
    expect(requestLines).toEqual([
      expect.objectContaining({
        requestId: "req-log",
        method: "GET",
        path: "/api/health",
        status: 200,
      }),
    ]);
    expect(JSON.stringify(logs)).not.toContain("hunter2");
    expect(JSON.stringify(logs)).not.toContain("sid=1");
  });
});
