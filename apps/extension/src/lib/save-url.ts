import type { HakoClient } from "@hako/sdk";
import type { SaveOutcome } from "../models/save-outcome.js";
import { describeError } from "./describe-error.js";
import { isSavableUrl } from "./is-savable-url.js";

export async function saveUrl(
  client: HakoClient | undefined,
  url: string | undefined,
): Promise<SaveOutcome> {
  if (!client) return { kind: "notConfigured" };
  if (!isSavableUrl(url)) return { kind: "restricted" };
  try {
    const { item, created } = await client.items.save({ url });
    return { kind: "saved", created, item };
  } catch (err) {
    return { kind: "error", error: describeError(err) };
  }
}
