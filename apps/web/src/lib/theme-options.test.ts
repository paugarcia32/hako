import { describe, expect, it } from "vitest";
import { parseThemeChoice } from "./theme.js";
import { themeOptions } from "./theme-options.js";

describe("themeOptions", () => {
  it("offers light, dark and system once each", () => {
    expect(themeOptions.map((option) => option.choice)).toEqual(["light", "dark", "system"]);
  });

  it("only system explains itself", () => {
    expect(themeOptions.filter((option) => option.hint).map((option) => option.choice)).toEqual([
      "system",
    ]);
  });

  it("every choice survives a round trip through storage parsing", () => {
    for (const option of themeOptions) {
      const stored = option.choice === "system" ? null : option.choice;
      expect(parseThemeChoice(stored)).toBe(option.choice);
    }
  });
});
