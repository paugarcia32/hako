import { ValidationError } from "../errors.js";

const cursorPattern = /^offset:(\d+)$/;

export function encodeRelevanceCursor(offset: number): string {
  return Buffer.from(`offset:${offset}`).toString("base64url");
}

export function decodeRelevanceCursor(cursor: string): number {
  const match = Buffer.from(cursor, "base64url").toString("utf8").match(cursorPattern);
  if (!match?.[1]) {
    throw new ValidationError("invalid_cursor", "The cursor is not valid", { cursor });
  }
  return Number(match[1]);
}
