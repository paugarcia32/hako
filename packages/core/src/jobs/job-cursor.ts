import type { JobCursor } from "@hako/db";
import { ValidationError } from "../errors.js";

const cursorPattern = /^([01]):(\d+):(\d+):(.+)$/;

export function encodeJobCursor({ rank, at, createdAt, id }: JobCursor): string {
  return Buffer.from(`${rank}:${at.getTime()}:${createdAt.getTime()}:${id}`).toString("base64url");
}

export function decodeJobCursor(cursor: string): JobCursor {
  const match = Buffer.from(cursor, "base64url").toString("utf8").match(cursorPattern);
  if (!match?.[1] || !match[2] || !match[3] || !match[4]) {
    throw new ValidationError("invalid_cursor", "The cursor is not valid", { cursor });
  }
  return {
    rank: Number(match[1]),
    at: new Date(Number(match[2])),
    createdAt: new Date(Number(match[3])),
    id: match[4],
  };
}
