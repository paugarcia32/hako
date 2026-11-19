import type { AccessLevel } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { hasLevel } from "./has-level.js";
import type { Actor } from "./models/actor.js";

function keyWith(level: AccessLevel): Actor {
  return { kind: "apiKey", id: "key-1", name: "cli", level, canDelete: false };
}

describe("hasLevel", () => {
  it.each<[AccessLevel, AccessLevel, boolean]>([
    ["read", "read", true],
    ["read", "add", false],
    ["read", "reorganize", false],
    ["add", "read", true],
    ["add", "add", true],
    ["add", "reorganize", false],
    ["reorganize", "read", true],
    ["reorganize", "add", true],
    ["reorganize", "reorganize", true],
  ])("a %s key %s access to %s", (keyLevel, required, expected) => {
    expect(hasLevel(keyWith(keyLevel), required)).toBe(expected);
  });

  it("gives the web session full access", () => {
    expect(hasLevel({ kind: "user" }, "reorganize")).toBe(true);
  });
});
