import { describe, expect, it } from "vitest";
import { parseCommand } from "./parse-command.js";

describe("parseCommand", () => {
  it.each([
    [[], { kind: "help" }],
    [["help"], { kind: "help" }],
    [["--help"], { kind: "help" }],
    [["list-users"], { kind: "list-users" }],
    [["reset-password"], { kind: "reset-password", generate: false }],
    [["reset-password", "--generate"], { kind: "reset-password", generate: true }],
    [
      ["reset-password", "ana@example.com"],
      { kind: "reset-password", email: "ana@example.com", generate: false },
    ],
    [
      ["set-role", "ana@example.com", "admin"],
      { kind: "set-role", email: "ana@example.com", role: "admin" },
    ],
    [["change-email", "me@example.com"], { kind: "change-email", newEmail: "me@example.com" }],
    [
      ["change-email", "old@example.com", "new@example.com"],
      { kind: "change-email", email: "old@example.com", newEmail: "new@example.com" },
    ],
  ])("parses %j", (args, expected) => {
    expect(parseCommand(args)).toEqual(expected);
  });

  it.each([
    [["reset"]],
    [["reset-password", "a@b.co", "extra"]],
    [["list-users", "extra"]],
    [["set-role", "a@b.co"]],
    [["set-role", "a@b.co", "owner"]],
    [["reset-password", "--force"]],
    [["change-email"]],
    [["change-email", "a@b.co", "c@d.co", "e@f.co"]],
    [["change-email", "a@b.co", "--generate"]],
  ])("refuses %j as a usage error", (args) => {
    expect(() => parseCommand(args)).toThrow(expect.objectContaining({ code: "usage" }));
  });
});
