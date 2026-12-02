import { ApiErrorBody } from "@hako/schemas";
import type { z } from "zod";
import { HakoApiError } from "./hako-api-error.js";
import { HakoNetworkError } from "./hako-network-error.js";
import { joinUrl } from "./join-url.js";
import type { HakoClientOptions } from "./models/hako-client-options.js";
import type { RequestOptions } from "./models/request-options.js";
import { readOperation } from "./read-operation.js";

async function toApiError(res: Response): Promise<HakoApiError> {
  const parsed = ApiErrorBody.safeParse(await res.json().catch(() => undefined));
  if (!parsed.success) {
    return new HakoApiError(res.status, undefined, `Server answered ${res.status}`);
  }
  if ("error" in parsed.data) {
    const { code, message, details } = parsed.data.error;
    return new HakoApiError(res.status, code, message, details);
  }
  return new HakoApiError(res.status, parsed.data.code, parsed.data.message);
}

function isAbort(err: unknown): boolean {
  return err instanceof Error && err.name === "AbortError";
}

export function createTransport(options: HakoClientOptions) {
  const fetchFn: typeof fetch = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
  const { auth } = options;
  const { sendUpload } = options;

  async function send(
    path: string,
    { method = "GET", body, form, signal, onOperation, onUploadProgress }: RequestOptions,
  ) {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth.kind === "bearer") headers.Authorization = `Bearer ${auth.apiKey}`;

    let res: Response;
    try {
      res =
        form && onUploadProgress && sendUpload
          ? await sendUpload(
              joinUrl(options.baseUrl, path),
              { method, headers, form, ...(signal && { signal }) },
              onUploadProgress,
            )
          : await fetchFn(joinUrl(options.baseUrl, path), {
              method,
              headers,
              credentials: auth.kind === "cookie" ? "same-origin" : "omit",
              ...(body !== undefined && { body: JSON.stringify(body) }),
              ...(form && { body: form }),
              ...(signal && { signal }),
            });
    } catch (err) {
      if (isAbort(err)) throw err;
      throw new HakoNetworkError("The Hako server could not be reached", { cause: err });
    }
    if (!res.ok) throw await toApiError(res);
    const operation = onOperation && readOperation(res.headers);
    if (operation) onOperation?.(operation);
    return res;
  }

  async function parse<T extends z.ZodType>(res: Response, schema: T): Promise<z.infer<T>> {
    const parsed = schema.safeParse(await res.json().catch(() => undefined));
    if (!parsed.success) {
      throw new HakoApiError(res.status, "invalid_response", "The server did not answer like Hako");
    }
    return parsed.data;
  }

  return {
    async json<T extends z.ZodType>(
      path: string,
      schema: T,
      request: RequestOptions = {},
    ): Promise<z.infer<T>> {
      return parse(await send(path, request), schema);
    },
    async jsonWithStatus<T extends z.ZodType>(
      path: string,
      schema: T,
      request: RequestOptions = {},
    ): Promise<{ status: number; data: z.infer<T> }> {
      const res = await send(path, request);
      return { status: res.status, data: await parse(res, schema) };
    },
    async empty(path: string, request: RequestOptions = {}): Promise<void> {
      await send(path, request);
    },
    async text(path: string, request: RequestOptions = {}): Promise<string> {
      return (await send(path, request)).text();
    },
  };
}
