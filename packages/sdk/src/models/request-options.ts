import type { MutationOptions } from "./mutation-options.js";

export type RequestOptions = MutationOptions & {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  // Sent as multipart instead of JSON.
  form?: FormData;
  signal?: AbortSignal | undefined;
};
