import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DesignTokens } from "./models/design-tokens.js";
import { TokenBuildError } from "./token-build-error.js";
import { tokensToTs } from "./tokens-to-ts.js";

const designTokens = DesignTokens.parse(
  JSON.parse(readFileSync(new URL("../design/tokens.json", import.meta.url), "utf8")),
);

describe("tokensToTs", () => {
  const ts = tokensToTs(designTokens);

  it("writes every color in both themes with aliases resolved to their values", () => {
    expect(ts).toContain('"accent": "#2F5D8A"');
    expect(ts).toContain('"accent": "#8DB4DB"');
    expect(ts).not.toMatch(/"\{[a-z-]+\}"/);
  });

  it("turns px values into numbers and leaves out the ones that aren't px", () => {
    expect(ts).toContain('"space-4": 16');
    expect(ts).toContain('"radius-full": 9999');
    expect(ts).not.toContain("reader-measure");
  });

  it("turns a relative line height into px", () => {
    const body = designTokens.type.groups
      .flatMap((g) => g.styles)
      .find((s) => s.name === "reader-body");
    expect(typeof body?.lineHeight).toBe("number");
    expect(ts).toMatch(/"reader-body": \{\s+"fontSize": 16,\s+"lineHeight": 26/);
  });

  it("fails on an alias that loops", () => {
    const tokens: DesignTokens = {
      ...designTokens,
      color: {
        tokens: [
          { name: "a", value: { light: "{b}", dark: "#000" } },
          { name: "b", value: { light: "{a}", dark: "#000" } },
        ],
      },
    };
    expect(() => tokensToTs(tokens)).toThrow(TokenBuildError);
  });
});
