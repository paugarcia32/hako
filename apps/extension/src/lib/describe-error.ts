import { HakoApiError, HakoNetworkError } from "@hako/sdk";
import type { ConnectionError } from "../models/connection-error.js";

export function describeError(err: unknown): ConnectionError {
  if (err instanceof HakoNetworkError) {
    return {
      kind: "unreachable",
      message: "Can't reach your Hako server. Check the URL and that the server is running.",
    };
  }
  if (err instanceof HakoApiError) {
    if (err.status === 401) {
      return { kind: "invalidKey", message: "The API key is invalid or was revoked." };
    }
    if (err.status === 403) {
      return { kind: "insufficientLevel", message: "This API key's level doesn't allow that." };
    }
    if (err.code === "invalid_response" || err.code === "route_not_found") {
      return { kind: "notHako", message: "That address doesn't answer like a Hako server." };
    }
  }
  return { kind: "other", message: err instanceof Error ? err.message : String(err) };
}
