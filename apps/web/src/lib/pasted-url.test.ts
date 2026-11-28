import { describe, expect, it } from "vitest";
import { pastedUrl } from "./pasted-url.js";

describe("pastedUrl", () => {
  it("takes a web link and trims the space around it", () => {
    expect(pastedUrl("  https://example.com/a?b=1\n")).toBe("https://example.com/a?b=1");
    expect(pastedUrl("http://localhost:3000")).toBe("http://localhost:3000");
  });

  it.each(["", "hello world", "example.com", "mailto:me@example.com", "javascript:alert(1)"])(
    "ignores %j",
    (text) => {
      expect(pastedUrl(text)).toBeUndefined();
    },
  );

  it("ignores text with a link inside it", () => {
    expect(pastedUrl("read this https://example.com")).toBeUndefined();
    expect(pastedUrl("https://a.com\nhttps://b.com")).toBeUndefined();
  });
});
