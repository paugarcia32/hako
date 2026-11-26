import { describe, expect, it } from "vitest";
import type { ParsedQuery } from "./models/parsed-query.js";
import type { QueryFilter } from "./models/query-filter.js";
import { hasText, isEmptyQuery, parseQuery } from "./parse-query.js";
import { quoteFilterValue } from "./quote-filter-value.js";

const text = (terms: string[], phrases: string[] = []) => ({ terms, phrases });
const only = (filter: QueryFilter): ParsedQuery => ({ text: text([]), filters: [filter] });

describe("parseQuery", () => {
  it.each<[string, ParsedQuery]>([
    ["sqlite wal", { text: text(["sqlite", "wal"]), filters: [] }],
    ['"write ahead log"', { text: text([], ["write ahead log"]), filters: [] }],
    ["tag:rust", only({ kind: "tag", values: ["rust"], negated: false })],
    ["-tag:rust", only({ kind: "tag", values: ["rust"], negated: true })],
    ["project:hako", only({ kind: "project", values: ["hako"], negated: false })],
    [
      'project:"side projects"',
      only({ kind: "project", values: ["side projects"], negated: false }),
    ],
    ["-project:work", only({ kind: "project", values: ["work"], negated: true })],
    ["no:project", only({ kind: "noProject", negated: false })],
    ["status:inbox", only({ kind: "status", values: ["inbox"], negated: false })],
    ["-status:archived", only({ kind: "status", values: ["archived"], negated: true })],
    ["type:article", only({ kind: "type", values: ["article"], negated: false })],
    ["type:link", only({ kind: "type", values: ["link"], negated: false })],
    ["type:video", only({ kind: "type", values: ["video"], negated: false })],
    ["type:post", only({ kind: "type", values: ["post"], negated: false })],
    ["is:untagged", only({ kind: "untagged", negated: false })],
    ["is:failed", only({ kind: "failed", negated: false })],
    ["is:limited", only({ kind: "limited", negated: false })],
    ["-is:limited", only({ kind: "limited", negated: true })],
    ["source:user", only({ kind: "source", values: ["user"], negated: false })],
    ["source:agent", only({ kind: "source", values: ["agent"], negated: false })],
    ["source:cli", only({ kind: "source", values: ["cli"], negated: false })],
    ["import:abc123", only({ kind: "import", values: ["abc123"], negated: false })],
    ["-import:abc123", only({ kind: "import", values: ["abc123"], negated: true })],
    ['source:"my agent"', only({ kind: "source", values: ["my agent"], negated: false })],
  ])("parses %s", (input, expected) => {
    expect(parseQuery(input)).toEqual(expected);
  });

  it.each<[string, QueryFilter]>([
    ["tag:rust,go", { kind: "tag", values: ["rust", "go"], negated: false }],
    ["-tag:rust,go", { kind: "tag", values: ["rust", "go"], negated: true }],
    ["project:hako,infra", { kind: "project", values: ["hako", "infra"], negated: false }],
    ["status:inbox,read", { kind: "status", values: ["inbox", "read"], negated: false }],
    ["-status:inbox,read", { kind: "status", values: ["inbox", "read"], negated: true }],
    ["type:article,video", { kind: "type", values: ["article", "video"], negated: false }],
    ['source:user,"my agent"', { kind: "source", values: ["user", "my agent"], negated: false }],
    ['project:"a, b"', { kind: "project", values: ["a, b"], negated: false }],
    ['tag:"a b",c', { kind: "tag", values: ["a b", "c"], negated: false }],
    ["tag:rust,", { kind: "tag", values: ["rust"], negated: false }],
    ["tag:,rust,,go,", { kind: "tag", values: ["rust", "go"], negated: false }],
    ["tag:rust,Rust", { kind: "tag", values: ["rust"], negated: false }],
    ["tag:TypeScript,rust", { kind: "tag", values: ["TypeScript", "rust"], negated: false }],
    ["is:failed,", { kind: "failed", negated: false }],
  ])("parses comma values in %s", (input, expected) => {
    expect(parseQuery(input)).toEqual(only(expected));
  });

  it("combines text and filters in any order", () => {
    expect(parseQuery('sqlite tag:database "write ahead" status:inbox -project:work wal')).toEqual({
      text: text(["sqlite", "wal"], ["write ahead"]),
      filters: [
        { kind: "tag", values: ["database"], negated: false },
        { kind: "status", values: ["inbox"], negated: false },
        { kind: "project", values: ["work"], negated: true },
      ],
    });
  });

  it("keeps repeated keys as separate filters", () => {
    expect(parseQuery("tag:a tag:b").filters).toEqual([
      { kind: "tag", values: ["a"], negated: false },
      { kind: "tag", values: ["b"], negated: false },
    ]);
  });

  it("accepts keys and enum values in any case and keeps tags as written", () => {
    expect(parseQuery("STATUS:Inbox Tag:Rust Project:Hako").filters).toEqual([
      { kind: "status", values: ["inbox"], negated: false },
      { kind: "tag", values: ["Rust"], negated: false },
      { kind: "project", values: ["Hako"], negated: false },
    ]);
  });

  it.each([
    ["color:red", ["color:red"]],
    ["status:done", ["status:done"]],
    ["status:inbox,done", ["status:inbox,done"]],
    ["type:pdf", ["type:pdf"]],
    ["is:great", ["is:great"]],
    ["is:untagged,failed", ["is:untagged,failed"]],
    ["no:tags", ["no:tags"]],
    ["tag:", ["tag:"]],
    ['tag:""', ["tag:"]],
    ["tag:,", ["tag:,"]],
    ["tag:,,", ["tag:,,"]],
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

describe("hasText and isEmptyQuery", () => {
  it("hasText is true only when there are terms or phrases", () => {
    expect(hasText(parseQuery("tag:a"))).toBe(false);
    expect(hasText(parseQuery("tag:a b"))).toBe(true);
    expect(hasText(parseQuery('"b c"'))).toBe(true);
  });

  it("isEmptyQuery is true without filters or text", () => {
    expect(isEmptyQuery(parseQuery('  "" '))).toBe(true);
    expect(isEmptyQuery(parseQuery("tag:a"))).toBe(false);
    expect(isEmptyQuery(parseQuery("a"))).toBe(false);
  });
});

describe("quoteFilterValue", () => {
  it("quotes values with spaces or commas so they parse back", () => {
    const values = ["side projects", "rust", "a,b"].map(quoteFilterValue);
    expect(values).toEqual(['"side projects"', "rust", '"a,b"']);
    expect(
      parseQuery(`project:${values[0]} tag:${values[1]} project:${values[2]}`).filters,
    ).toEqual([
      { kind: "project", values: ["side projects"], negated: false },
      { kind: "tag", values: ["rust"], negated: false },
      { kind: "project", values: ["a,b"], negated: false },
    ]);
  });
});
