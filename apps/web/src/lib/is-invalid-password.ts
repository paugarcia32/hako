import { HakoApiError } from "@hako/sdk";

export function isInvalidPassword(err: unknown): boolean {
  return err instanceof HakoApiError && err.code === "INVALID_PASSWORD";
}
