import { ApiErrorBody } from "@hako/schemas";
import type { z } from "zod";
import { ApiRequestError } from "./api-request-error.js";

// TODO(sdk): move these calls into packages/sdk once it exists.
async function toError(res: Response): Promise<ApiRequestError> {
  const parsed = ApiErrorBody.safeParse(await res.json().catch(() => undefined));
  if (!parsed.success)
    return new ApiRequestError(res.status, undefined, `Server answered ${res.status}`);
  const body = "error" in parsed.data ? parsed.data.error : parsed.data;
  return new ApiRequestError(res.status, body.code, body.message);
}

async function send(path: string, init: RequestInit): Promise<Response> {
  const res = await fetch(path, { credentials: "same-origin", ...init });
  if (!res.ok) throw await toError(res);
  return res;
}

function jsonInit(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export async function getJson<T extends z.ZodType>(
  path: string,
  schema: T,
  signal?: AbortSignal,
): Promise<z.infer<T>> {
  const res = await send(path, signal ? { signal } : {});
  return schema.parse(await res.json());
}

export async function postJson<T extends z.ZodType>(
  path: string,
  body: unknown,
  schema: T,
): Promise<z.infer<T>> {
  const res = await send(path, jsonInit("POST", body));
  return schema.parse(await res.json());
}

export async function postJsonWithStatus<T extends z.ZodType>(
  path: string,
  body: unknown,
  schema: T,
): Promise<{ status: number; data: z.infer<T> }> {
  const res = await send(path, jsonInit("POST", body));
  return { status: res.status, data: schema.parse(await res.json()) };
}

export async function patchJson<T extends z.ZodType>(
  path: string,
  body: unknown,
  schema: T,
): Promise<z.infer<T>> {
  const res = await send(path, jsonInit("PATCH", body));
  return schema.parse(await res.json());
}

export async function deleteResource(path: string): Promise<void> {
  await send(path, { method: "DELETE" });
}
