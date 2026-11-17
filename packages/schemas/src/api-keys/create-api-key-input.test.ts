import { describe, expect, it } from "vitest";
import { CreateApiKeyInput } from "./create-api-key-input.js";

describe("CreateApiKeyInput", () => {
  it("accepts a name and a known level, trimming the name", () => {
    expect(CreateApiKeyInput.parse({ name: "  cli  ", level: "add" })).toEqual({
      name: "cli",
      level: "add",
    });
  });

  it.each([
    [{ name: "", level: "read" }],
    [{ name: "   ", level: "read" }],
    [{ name: "x".repeat(33), level: "read" }],
    [{ name: "cli", level: "admin" }],
    [{ name: "cli" }],
  ])("rejects %j", (input) => {
    expect(CreateApiKeyInput.safeParse(input).success).toBe(false);
  });
});
