import { describe, expect, it } from "vitest";
import { ValidationError } from "../errors.js";
import { normalizeUrl } from "./normalize-url.js";

describe("normalizeUrl", () => {
  it.each([
    ["HTTPS://Example.COM/Path", "https://example.com/Path"],
    ["  https://example.com  ", "https://example.com/"],
    ["https://example.com:443/a", "https://example.com/a"],
    ["http://example.com:80/a", "http://example.com/a"],
    ["http://example.com:8080/a", "http://example.com:8080/a"],
    ["https://example.com/a#section", "https://example.com/a"],
    ["https://example.com/a?utm_source=x&utm_medium=y", "https://example.com/a"],
    ["https://example.com/a?UTM_Campaign=x&id=1", "https://example.com/a?id=1"],
    ["https://example.com/a?fbclid=1&q=x&gclid=2&msclkid=3", "https://example.com/a?q=x"],
    ["https://example.com/a?b=2&a=1&c=3", "https://example.com/a?a=1&b=2&c=3"],
    ["https://example.com/a?tag=y&tag=x", "https://example.com/a?tag=y&tag=x"],
    ["https://example.com/a?", "https://example.com/a"],
  ])("normalizes %s to %s", (input, expected) => {
    expect(normalizeUrl(input)).toBe(expected);
  });

  it.each([
    ["ftp://example.com/file", "unsupported_url"],
    ["mailto:someone@example.com", "unsupported_url"],
    ["javascript:alert(1)", "unsupported_url"],
    ["not a url", "invalid_url"],
    ["example.com/no-scheme", "invalid_url"],
  ])("rejects %s with %s", (input, code) => {
    expect(() => normalizeUrl(input)).toThrow(ValidationError);
    expect(() => normalizeUrl(input)).toThrow(expect.objectContaining({ code }));
  });
});
