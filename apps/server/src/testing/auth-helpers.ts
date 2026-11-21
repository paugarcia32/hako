import { type AccessLevel, CreatedApiKey } from "@hako/schemas";
import type { HakoApp } from "../models/app-env.js";
import type { TestCredentials } from "../models/test-auth.js";

export const testBaseUrl = "http://localhost:3000";
export const ownerCredentials: TestCredentials = {
  email: "owner@example.com",
  password: "correct horse battery staple",
};

export function authRequest(
  path: string,
  body: unknown,
  headers: Record<string, string> = {},
): Request {
  return new Request(`${testBaseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: testBaseUrl, ...headers },
    body: JSON.stringify(body),
  });
}

export function sessionCookie(res: Response): string {
  const cookie = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0] ?? "")
    .filter((c) => c.includes("session_token="))
    .join("; ");
  if (!cookie) throw new Error(`No session cookie in a ${res.status} response`);
  return cookie;
}

export async function signUpOwner(app: HakoApp, credentials = ownerCredentials) {
  const res = await app.request(
    authRequest("/api/auth/sign-up/email", { name: credentials.email, ...credentials }),
  );
  if (!res.ok) throw new Error(`Sign-up failed with ${res.status}: ${await res.text()}`);
  return { cookie: sessionCookie(res) };
}

export async function signInOwner(
  app: HakoApp,
  headers: Record<string, string> = {},
  credentials = ownerCredentials,
) {
  const res = await app.request(authRequest("/api/auth/sign-in/email", credentials, headers));
  if (!res.ok) throw new Error(`Sign-in failed with ${res.status}: ${await res.text()}`);
  return { cookie: sessionCookie(res) };
}

export async function createTestApiKey(
  app: HakoApp,
  cookie: string,
  level: AccessLevel,
  canDelete = false,
): Promise<CreatedApiKey> {
  const res = await app.request(`${testBaseUrl}/api/api-keys`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: testBaseUrl, Cookie: cookie },
    body: JSON.stringify({ name: `${level} key`, level, canDelete }),
  });
  if (res.status !== 201) throw new Error(`Key creation failed with ${res.status}`);
  return CreatedApiKey.parse(await res.json());
}
