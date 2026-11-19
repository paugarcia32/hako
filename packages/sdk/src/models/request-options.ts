import type { MutationOptions } from "./mutation-options.js";

export type RequestOptions = MutationOptions & {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  signal?: AbortSignal | undefined;
};
