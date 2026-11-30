import { describe, expect, it } from "vitest";
import { themeColorContent } from "./theme-color.js";

describe("themeColorContent", () => {
  it("keeps the system colour of each meta when the theme follows the system", () => {
    expect(themeColorContent("system", "light-bg", "dark-bg")).toBe("light-bg");
  });

  it("uses the app background for a chosen theme, whatever the system says", () => {
    expect(themeColorContent("dark", "light-bg", "dark-bg")).toBe("dark-bg");
    expect(themeColorContent("light", "dark-bg", "light-bg")).toBe("light-bg");
  });

  it("falls back to the system colour when the background can't be read", () => {
    expect(themeColorContent("dark", "light-bg", "")).toBe("light-bg");
  });
});
