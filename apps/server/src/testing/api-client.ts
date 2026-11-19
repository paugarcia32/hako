import type { HakoApp } from "../models/app-env.js";
import { testBaseUrl } from "./auth-helpers.js";

// `credential` is a session cookie or an API key (`hako_…`).
export function apiClient(app: HakoApp, credential: string) {
  const auth: Record<string, string> = credential.startsWith("hako_")
    ? { Authorization: `Bearer ${credential}` }
    : { Cookie: credential };

  function call(method: string, path: string, body?: unknown) {
    const headers: Record<string, string> = { ...auth, Origin: testBaseUrl };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return app.request(`${testBaseUrl}${path}`, {
      method,
      headers,
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  }

  return {
    get: (path: string) => call("GET", path),
    post: (path: string, body: unknown) => call("POST", path, body),
    patch: (path: string, body: unknown) => call("PATCH", path, body),
    put: (path: string, body: unknown) => call("PUT", path, body),
    delete: (path: string) => call("DELETE", path),
  };
}
