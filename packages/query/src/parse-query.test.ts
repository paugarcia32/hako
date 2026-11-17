import { describe, expect, it } from "vitest";
import type { ParsedQuery } from "./models/parsed-query.js";
import { hasText, parseQuery } from "./parse-query.js";
import { quoteFilterValue } from "./quote-filter-value.js";

const text = (terms: string[], phrases: string[] = []) => ({ terms, phrases });

describe("parseQuery", () => {
  it.each<[string, ParsedQuery]>([
    ["sqlite wal", { text: text(["sqlite", "wal"]), filters: [] }],
    ['"write ahead log"', { text: text([], ["write ahead log"]), filters: [] }],
    ["tag:rust", { text: text([]), filters: [{ kind: "tag", name: "rust", negated: false }] }],
    ["-tag:rust", { text: text([]), filters: [{ kind: "tag", name: "rust", negated: true }] }],
    [
      "project:hako",
      { text: text([]), filters: [{ kind: "project", name: "hako", negated: false }] },
    ],
    [
      'project:"side projects"',
      { text: text([]), filters: [{ kind: "project", name: "side projects", negated: false }] },
    ],
    [
      "-project:work",
      { text: text([]), filters: [{ kind: "project", name: "work", negated: true }] },
    ],
    ["no:project", { text: text([]), filters: [{ kind: "noProject", negated: false }] }],
    [
      "status:inbox",
      { text: text([]), filters: [{ kind: "status", status: "inbox", negated: false }] },
    ],
    [
      "-status:archived",
      { text: text([]), filters: [{ kind: "status", status: "archived", negated: true }] },
    ],
    [
      "type:article",
      { text: text([]), filters: [{ kind: "type", type: "article", negated: false }] },
    ],
    ["type:link", { text: text([]), filters: [{ kind: "type", type: "link", negated: false }] }],
    ["is:untagged", { text: text([]), filters: [{ kind: "untagged", negated: false }] }],
    ["is:failed", { text: text([]), filters: [{ kind: "failed", negated: false }] }],
  ])("parses %s", (input, expected) => {
    expect(parseQuery(input)).toEqual(expected);
  });

  it("combines text and filters in any order", () => {
    expect(parseQuery('sqlite tag:database "write ahead" status:inbox -project:work wal')).toEqual({
      text: text(["sqlite", "wal"], ["write ahead"]),
      filters: [
        { kind: "tag", name: "database", negated: false },
        { kind: "status", status: "inbox", negated: false },
        { kind: "project", name: "work", negated: true },
      ],
    });
  });

  it("keeps repeated keys as separate filters", () => {
    expect(parseQuery("tag:a tag:b").filters).toEqual([
      { kind: "tag", name: "a", negated: false },
      { kind: "tag", name: "b", negated: false },
    ]);
  });

  it("accepts keys and enum values in any case", () => {
    expect(parseQuery("STATUS:Inbox Tag:Rust").filters).toEqual([
      { kind: "status", status: "inbox", negated: false },
      { kind: "tag", name: "Rust", negated: false },
    ]);
  });

  it.each([
    ["color:red", ["color:red"]],
    ["status:done", ["status:done"]],
    ["type:video", ["type:video"]],
    ["is:great", ["is:great"]],
    ["no:tags", ["no:tags"]],
    ["tag:", ["tag:"]],
    ['tag:""', ["tag:"]],
    ["https://example.com/a", ["https://example.com/a"]],
  ])("treats %s as free text", (input, terms) => {
    expect(parseQuery(input)).toEqual({ text: text(terms), filters: [] });
  });

  it.each<[string, ParsedQuery["text"]]>([
    ["", text([])],
    ["   \t ", text([])],
    ['"', text([])],
    ['""', text([])],
    ['"unterminated phrase', text([], ["unterminated phrase"])],
    ['"a  b"   c', text(["c"], ["a b"])],
    ['foo"bar baz"', text(["foobar baz"])],
    ["AND OR NEAR( ) * -", text(["AND", "OR", "NEAR(", ")", "*", "-"])],
    ['-"x"', text(["-x"])],
  ])("handles messy input %j", (input, expected) => {
    expect(parseQuery(input).text).toEqual(expected);
  });
});

describe("hasText", () => {
  it("is true only when there are terms or phrases", () => {
    expect(hasText(parseQuery("tag:a"))).toBe(false);
    expect(hasText(parseQuery("tag:a b"))).toBe(true);
    expect(hasText(parseQuery('"b c"'))).toBe(true);
  });
});

describe("quoteFilterValue", () => {
  it("quotes values with spaces so they parse back", () => {
    const query = `project:${quoteFilterValue("side projects")} tag:${quoteFilterValue("rust")}`;
    expect(query).toBe('project:"side projects" tag:rust');
    expect(parseQuery(query).filters).toEqual([
      { kind: "project", name: "side projects", negated: false },
      { kind: "tag", name: "rust", negated: false },
    ]);
  });
});
