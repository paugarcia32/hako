import { describe, expect, it } from "vitest";
import { parseThemeChoice, resolveTheme } from "./theme.js";

describe("theme", () => {
  it.each([
    ["light", true, "light"],
    ["dark", false, "dark"],
  ] as const)(
    "a stored %s choice wins over the system (system dark: %s)",
    (stored, dark, expected) => {
      expect(resolveTheme(parseThemeChoice(stored), dark)).toBe(expected);
    },
  );

  it.each([
    [true, "dark"],
    [false, "light"],
  ] as const)("with no stored choice it follows the system (system dark: %s)", (dark, expected) => {
    expect(resolveTheme(parseThemeChoice(null), dark)).toBe(expected);
  });

  it("treats an unknown stored value as system", () => {
    expect(parseThemeChoice("sepia")).toBe("system");
  });
});
