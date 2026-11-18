import { describe, expect, it } from "vitest";
import { hostPermissionPattern, itemUrl, parseServerUrl } from "./server-url.js";

describe("parseServerUrl", () => {
  it.each([
    ["https://hako.example.com", "https://hako.example.com"],
    ["  https://hako.example.com/  ", "https://hako.example.com"],
    ["http://localhost:5173/", "http://localhost:5173"],
    ["https://example.com/hako//", "https://example.com/hako"],
  ])("normalizes %j", (input, expected) => {
    expect(parseServerUrl(input)).toBe(expected);
  });

  it.each([
    "",
    "hako.example.com",
    "ftp://hako.example.com",
    "https://user:pw@hako.example.com",
    "https://hako.example.com/?x=1",
    "https://hako.example.com/#top",
  ])("rejects %j", (input) => {
    expect(parseServerUrl(input)).toBeUndefined();
  });
});

describe("hostPermissionPattern", () => {
  it("covers only the server's host, without the port", () => {
    expect(hostPermissionPattern("http://localhost:5173")).toBe("http://localhost/*");
    expect(hostPermissionPattern("https://example.com/hako")).toBe("https://example.com/*");
  });
});

describe("itemUrl", () => {
  it("links to the item page under the server URL", () => {
    expect(itemUrl("https://example.com/hako", "a/b")).toBe("https://example.com/hako/items/a%2Fb");
  });
});
