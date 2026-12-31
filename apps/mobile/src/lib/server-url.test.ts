import { describe, expect, it } from "vitest";
import { displayServerUrl, normalizeServerUrl } from "./server-url.js";

describe("normalizeServerUrl", () => {
  it.each([
    ["hako.home.lan", "https://hako.home.lan"],
    ["  https://hako.example.com/ ", "https://hako.example.com"],
    ["http://192.168.1.20:3000", "http://192.168.1.20:3000"],
    ["https://example.com/hako/", "https://example.com/hako"],
  ])("reads %j as %j", (input, expected) => {
    expect(normalizeServerUrl(input)).toBe(expected);
  });

  it.each(["", "   ", "ftp://example.com", "https://"])("refuses %j", (input) => {
    expect(normalizeServerUrl(input)).toBeUndefined();
  });
});

describe("displayServerUrl", () => {
  it("hides https but keeps http visible", () => {
    expect(displayServerUrl("https://hako.home.lan")).toBe("hako.home.lan");
    expect(displayServerUrl("http://10.0.0.2:3000")).toBe("http://10.0.0.2:3000");
  });
});
