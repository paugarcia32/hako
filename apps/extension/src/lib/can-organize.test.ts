import { describe, expect, it } from "vitest";
import { canOrganize } from "./can-organize.js";

describe("canOrganize", () => {
  it.each([
    ["read", false],
    ["add", false],
    ["reorganize", true],
  ] as const)("a %s key shows the controls: %s", (level, expected) => {
    expect(canOrganize({ kind: "apiKey", name: "Browser extension", level })).toBe(expected);
  });

  it("shows the controls to a signed-in user", () => {
    expect(canOrganize({ kind: "user" })).toBe(true);
  });
});
