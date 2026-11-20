import type { FeedEntryCursor } from "@hako/db";
import { ValidationError } from "../errors.js";

export function encodeEntryCursor({ publishedAt, id }: FeedEntryCursor): string {
  return Buffer.from(`${publishedAt.getTime()}:${id}`).toString("base64url");
}

export function decodeEntryCursor(cursor: string): FeedEntryCursor {
  const text = Buffer.from(cursor, "base64url").toString("utf8");
  const separator = text.indexOf(":");
  const time = Number(text.slice(0, separator));
  const id = text.slice(separator + 1);
  if (separator < 1 || !Number.isSafeInteger(time) || !id) {
    throw new ValidationError("invalid_cursor", "The cursor is not valid", { cursor });
  }
  return { publishedAt: new Date(time), id };
}
