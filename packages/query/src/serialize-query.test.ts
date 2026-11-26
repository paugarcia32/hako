import { describe, expect, it } from "vitest";
import { normalizeQuery } from "./normalize-query.js";
import { parseQuery } from "./parse-query.js";
import { serializeQuery } from "./serialize-query.js";

const syntaxRows = [
  "sqlite wal",
  '"write ahead log"',
  "tag:rust",
  "-tag:rust",
  "project:hako",
  'project:"side projects"',
  "-project:work",
  "no:project",
  "-no:project",
  "status:inbox",
  "-status:archived",
  "type:article",
  "type:link",
  "type:video",
  "type:post",
  "is:untagged",
  "-is:untagged",
  "is:failed",
  "is:limited",
  "tag:rust,go",
  "-tag:rust,go",
  "project:hako,infra",
  "status:inbox,read",
  "type:article,video",
  "source:user",
  "source:agent",
  "source:cli",
  'source:"my agent"',
  "import:abc123",
  "-import:abc123 is:failed",
  'project:"a, b"',
  'tag:"a b",c',
  "tag:rust,",
  "tag:a tag:b",
  "STATUS:Inbox Tag:Rust",
  "tag:TypeScript,Rust",
  '-tag:"Machine Learning",go',
  'sqlite tag:database "write ahead" status:inbox -project:work wal',
  "color:red status:done tag: tag:, is:untagged,failed",
  'foo"bar baz" -"x" -"a b"',
  't"ag:rust" s"tatus:in box"',
  "AND OR NEAR( ) * -",
  "https://example.com/a?b=c",
];

describe("serializeQuery", () => {
  it.each(syntaxRows)("round-trips %j", (input) => {
    const ast = parseQuery(input);
    expect(parseQuery(serializeQuery(ast))).toEqual(ast);
  });

  it.each([
    ["wal tag:Rust sqlite", "wal sqlite tag:Rust"],
    ['tag:docker status:inbox "a phrase" word', 'word "a phrase" tag:docker status:inbox'],
    ['project:"side projects",infra', 'project:"side projects",infra'],
    ['project:"a, b"', 'project:"a, b"'],
    ["tag:rust,,go,", "tag:rust,go"],
    ["-IS:Failed No:Project", "-is:failed no:project"],
    ["  tag:a    tag:b ", "tag:a tag:b"],
    ['t"ag:rust"', 't"ag:rust"'],
  ])("normalizes %j to %j", (input, expected) => {
    expect(normalizeQuery(input)).toBe(expected);
  });
});
