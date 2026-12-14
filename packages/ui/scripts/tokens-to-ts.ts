import type { DesignTokens, TypeStyle } from "./models/design-tokens.js";
import { TokenBuildError } from "./token-build-error.js";
import { themedValue } from "./tokens-to-css.js";

const themes = ["light", "dark"] as const;
const aliasPattern = /^\{([A-Za-z0-9_.-]+)\}$/;

function resolveColor(
  tokens: DesignTokens,
  name: string,
  theme: (typeof themes)[number],
  seen: ReadonlySet<string> = new Set(),
): string {
  const token = tokens.color.tokens.find((t) => t.name === name);
  if (!token || seen.has(name)) {
    throw new TokenBuildError(`Color alias "${name}" points to an unknown token or loops`);
  }
  const value = themedValue(token, theme);
  const alias = aliasPattern.exec(value)?.[1];
  return alias === undefined ? value : resolveColor(tokens, alias, theme, new Set([...seen, name]));
}

function pixels(value: string | number, owner: string): number {
  if (typeof value === "number") return value;
  const match = /^(-?\d+(?:\.\d+)?)(?:px)?$/.exec(value);
  if (!match?.[1]) throw new TokenBuildError(`"${owner}" is not in px: ${value}`);
  return Number(match[1]);
}

function nativeTypeStyle(style: TypeStyle) {
  const fontSize = pixels(style.fontSize, style.name);
  const lineHeight =
    typeof style.lineHeight === "number"
      ? Math.round(fontSize * style.lineHeight)
      : pixels(style.lineHeight, style.name);
  return {
    fontSize,
    lineHeight,
    fontWeight: String(style.fontWeight),
    letterSpacing: style.letterSpacing ? pixels(style.letterSpacing, style.name) : 0,
  };
}

function constant(name: string, value: unknown): string {
  return `export const ${name} = ${JSON.stringify(value, null, 2)} as const;`;
}

// The tokens as plain numbers and colors for React Native, which has no CSS variables.
export function tokensToTs(tokens: DesignTokens): string {
  const colors = Object.fromEntries(
    themes.map((theme) => [
      theme,
      Object.fromEntries(
        tokens.color.tokens.map((t) => [t.name, resolveColor(tokens, t.name, theme)]),
      ),
    ]),
  );
  const named = (list: { name: string; value: string }[]) =>
    Object.fromEntries(
      list.filter((t) => t.value.endsWith("px")).map((t) => [t.name, pixels(t.value, t.name)]),
    );
  const durations = Object.fromEntries(
    tokens.duration.tokens.map((t) => [t.name, Number.parseInt(t.value, 10)]),
  );
  const typeStyles = Object.fromEntries(
    tokens.type.groups.flatMap((g) => g.styles).map((s) => [s.name, nativeTypeStyle(s)]),
  );

  return [
    "// Generated from design/tokens.json by scripts/build-tokens.ts. Do not edit.",
    "",
    constant("nativeColors", colors),
    "",
    constant("nativeSpacing", named(tokens.spacing.tokens)),
    "",
    constant("nativeRadius", named(tokens.radius.tokens)),
    "",
    constant("nativeSizes", named(tokens.size.tokens)),
    "",
    constant("nativeDurations", durations),
    "",
    constant("nativeTypeStyles", typeStyles),
    "",
  ].join("\n");
}
