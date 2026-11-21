import { describe, expect, it } from "vitest";
import { parseCommand } from "./parse-command.js";

describe("parseCommand", () => {
  it.each([
    [[], { kind: "help" }],
    [["help"], { kind: "help" }],
    [["--help"], { kind: "help" }],
    [["reset-password"], { kind: "reset-password", generate: false }],
    [["reset-password", "--generate"], { kind: "reset-password", generate: true }],
    [["change-email", "me@example.com"], { kind: "change-email", email: "me@example.com" }],
  ])("parses %j", (args, expected) => {
    expect(parseCommand(args)).toEqual(expected);
  });

  it.each([
    [["reset"]],
    [["reset-password", "extra"]],
    [["reset-password", "--force"]],
    [["change-email"]],
    [["change-email", "a@b.co", "c@d.co"]],
    [["change-email", "a@b.co", "--generate"]],
  ])("refuses %j as a usage error", (args) => {
    expect(() => parseCommand(args)).toThrow(expect.objectContaining({ code: "usage" }));
  });
});
