import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DesignTokens } from "./models/design-tokens.js";
import { TokenBuildError } from "./token-build-error.js";
import { tokensToCss } from "./tokens-to-css.js";

const designTokens = DesignTokens.parse(
  JSON.parse(readFileSync(new URL("../design/tokens.json", import.meta.url), "utf8")),
);

function withColors(colors: DesignTokens["color"]["tokens"]): DesignTokens {
  return { ...designTokens, color: { tokens: colors } };
}

function blockOf(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  return css.slice(start, css.indexOf("}", start));
}

describe("tokensToCss", () => {
  const css = tokensToCss(designTokens);

  it("writes every color in the light and the dark theme", () => {
    const light = blockOf(css, '[data-theme="light"]');
    const dark = blockOf(css, '[data-theme="dark"]');
    const system = blockOf(css, ":root:not([data-theme])");
    for (const { name } of designTokens.color.tokens) {
      expect(light).toContain(`--${name}: `);
      expect(dark).toContain(`--${name}: `);
      expect(system).toContain(`--${name}: `);
    }
  });

  it("resolves aliases to CSS variables", () => {
    expect(blockOf(css, '[data-theme="dark"]')).toContain("--accent: var(--accent-ink);");
  });

  it("fails on an alias to an unknown token", () => {
    const tokens = withColors([{ name: "accent", value: { light: "{nope}", dark: "#000" } }]);
    expect(() => tokensToCss(tokens)).toThrow(TokenBuildError);
  });

  it("fails on a color without a dark value", () => {
    const tokens = withColors([{ name: "accent", value: { light: "#000" } }]);
    expect(() => tokensToCss(tokens)).toThrow(TokenBuildError);
  });

  it("contains every token", () => {
    const names = [
      ...designTokens.color.tokens,
      ...designTokens.spacing.tokens,
      ...designTokens.radius.tokens,
      ...designTokens.shadow.tokens,
      ...designTokens.size.tokens,
      ...designTokens.duration.tokens,
      ...designTokens.easing.tokens,
    ].map((t) => t.name);
    for (const name of names) expect(css).toContain(`--${name}: `);

    const typeStyles = designTokens.type.groups.flatMap((g) => g.styles);
    for (const { name } of typeStyles) {
      expect(css).toContain(`--text-${name.replace(/^text-/, "")}: `);
    }
  });

  it("maps colors to Tailwind theme keys named after the tokens", () => {
    const mapping = blockOf(css, "@theme inline");
    expect(mapping).toContain("--background-color-surface: var(--bg-surface);");
    expect(mapping).toContain("--text-color-tertiary: var(--text-tertiary);");
    expect(mapping).toContain("--border-color-strong: var(--border-strong);");
    expect(mapping).toContain("--color-accent: var(--accent);");
  });
});
