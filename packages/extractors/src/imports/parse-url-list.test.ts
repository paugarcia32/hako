import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseUrlList } from "./parse-url-list.js";

const fixture = readFileSync(new URL("./__fixtures__/url-list.txt", import.meta.url), "utf8");

describe("parseUrlList", () => {
  it("takes one entry per line, trimmed, skipping blank lines and comments", () => {
    expect(parseUrlList(fixture).map((entry) => entry.url)).toEqual([
      "https://example.com/one",
      "https://example.com/two?utm_source=x",
      "not a url",
      "ftp://example.com/file",
    ]);
  });

  it("handles Windows line endings and a byte order mark", () => {
    expect(parseUrlList("﻿https://a.com\r\nhttps://b.com\r\n").map((entry) => entry.url)).toEqual([
      "https://a.com",
      "https://b.com",
    ]);
  });
});
