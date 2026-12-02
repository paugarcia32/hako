import { describe, expect, it } from "vitest";
import { parseResponseHeaders } from "./xhr-upload.js";

describe("parseResponseHeaders", () => {
  it("reads the raw XMLHttpRequest header block, keeping colons inside values", () => {
    const headers = parseResponseHeaders(
      "content-type: application/json\r\nx-hako-operation: op-1\r\nlink: <https://h/a>; rel=next\r\n",
    );

    expect(headers.get("Content-Type")).toBe("application/json");
    expect(headers.get("x-hako-operation")).toBe("op-1");
    expect(headers.get("link")).toBe("<https://h/a>; rel=next");
  });

  it("returns no headers for an empty block", () => {
    expect([...parseResponseHeaders("").keys()]).toEqual([]);
  });
});
