import { describe, expect, it } from "vitest";
import { decodeTimeIdCursor, encodeTimeIdCursor } from "./time-id-cursor.js";

describe("timeIdCursor", () => {
  it("decodes what it encodes, ids with colons included", () => {
    const cursor = { at: new Date(1_700_000_000_123), id: "op:1" };
    expect(decodeTimeIdCursor(encodeTimeIdCursor(cursor))).toEqual(cursor);
  });

  it.each([
    "",
    "bm9wZQ",
    Buffer.from("12:").toString("base64url"),
    Buffer.from("x:1").toString("base64url"),
  ])("rejects %j as invalid_cursor", (cursor) => {
    expect(() => decodeTimeIdCursor(cursor)).toThrow(
      expect.objectContaining({ code: "invalid_cursor" }),
    );
  });
});
