import { HealthResponse } from "@hako/schemas";
import { getJson } from "./request.js";

export function fetchHealth(signal?: AbortSignal) {
  return getJson("/api/health", HealthResponse, signal);
}
