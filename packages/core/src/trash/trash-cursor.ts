import type { TrashCursor } from "@hako/db";
import { ValidationError } from "../errors.js";

const cursorPattern = /^(\d+):(.+)$/;

export function encodeTrashCursor({ createdAt, id }: TrashCursor): string {
  return Buffer.from(`${createdAt.getTime()}:${id}`).toString("base64url");
}

export function decodeTrashCursor(cursor: string): TrashCursor {
  const match = Buffer.from(cursor, "base64url").toString("utf8").match(cursorPattern);
  if (!match?.[1] || !match[2]) {
    throw new ValidationError("invalid_cursor", "The cursor is not valid", { cursor });
  }
  return { createdAt: new Date(Number(match[1])), id: match[2] };
}
