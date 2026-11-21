import type { TimeIdCursor } from "@hako/db";
import { ValidationError } from "../errors.js";

const cursorPattern = /^(\d+):(.+)$/;

export function encodeTimeIdCursor({ at, id }: TimeIdCursor): string {
  return Buffer.from(`${at.getTime()}:${id}`).toString("base64url");
}

export function decodeTimeIdCursor(cursor: string): TimeIdCursor {
  const match = Buffer.from(cursor, "base64url").toString("utf8").match(cursorPattern);
  const time = Number(match?.[1]);
  if (!match?.[2] || !Number.isSafeInteger(time)) {
    throw new ValidationError("invalid_cursor", "The cursor is not valid", { cursor });
  }
  return { at: new Date(time), id: match[2] };
}
