import type { ColorToken, DesignTokens, TypeStyle } from "./models/design-tokens.js";
import { TokenBuildError } from "./token-build-error.js";

const themes = ["light", "dark"] as const;
const aliasPattern = /^\{([A-Za-z0-9_.-]+)\}$/;

// @fontsource-variable registers its faces under "<Family> Variable".
const fontFamilyRenames: Record<string, string> = { Inter: "Inter Variable" };

export function themedValue(token: ColorToken, theme: (typeof themes)[number]): string {
  if (typeof token.value === "string") {
    throw new TokenBuildError(`Color "${token.name}" needs a light and a dark value`);
  }
  const value = token.value[theme];
  if (value === undefined) {
    throw new TokenBuildError(`Color "${token.name}" has no ${theme} value`);
  }
  return value;
}

function resolveAlias(value: string, owner: string, known: ReadonlySet<string>): string {
  const alias = aliasPattern.exec(value)?.[1];
  if (alias === undefined) return value;
  if (alias === owner || !known.has(alias)) {
    throw new TokenBuildError(`Color "${owner}" points to unknown token "${alias}"`);
  }
  return `var(--${alias})`;
}

function tailwindColorKey(name: string): string {
  if (name === "border") return "--border-color-default";
  if (name.startsWith("border-")) return `--border-color-${name.slice("border-".length)}`;
  if (name.startsWith("bg-")) return `--background-color-${name.slice("bg-".length)}`;
  if (name.startsWith("text-")) return `--text-color-${name.slice("text-".length)}`;
  return `--color-${name}`;
}

function typeUtilityName(style: TypeStyle): string {
  return style.name.startsWith("text-") ? style.name.slice("text-".length) : style.name;
}

function renameFamilies(stack: string): string {
  return stack.replace(/"([^"]+)"/g, (quoted, family: string) => {
    const renamed = fontFamilyRenames[family];
    return renamed ? `"${renamed}"` : quoted;
  });
}

function block(selector: string, lines: string[], indent = ""): string {
  const body = lines.map((line) => `${indent}  ${line}`);
  return [`${indent}${selector} {`, ...body, `${indent}}`].join("\n");
}

function themeLines(tokens: DesignTokens, theme: (typeof themes)[number]): string[] {
  const known = new Set(tokens.color.tokens.map((t) => t.name));
  const colors = tokens.color.tokens.map(
    (t) => `--${t.name}: ${resolveAlias(themedValue(t, theme), t.name, known)};`,
  );
  const shadows = tokens.shadow.tokens.map((t) => {
    const value = typeof t.value === "string" ? t.value : t.value[theme];
    if (value === undefined) throw new TokenBuildError(`Shadow "${t.name}" has no ${theme} value`);
    return `--${t.name}: ${value};`;
  });
  return [`color-scheme: ${theme};`, ...colors, ...shadows];
}

function typeLines(style: TypeStyle): string[] {
  const key = `--text-${typeUtilityName(style)}`;
  return [
    `${key}: ${style.fontSize};`,
    `${key}--line-height: ${style.lineHeight};`,
    `${key}--font-weight: ${style.fontWeight};`,
    `${key}--letter-spacing: ${style.letterSpacing ?? "0"};`,
  ];
}

function readerDeclarations(styles: TypeStyle[], name: string): string[] {
  const style = styles.find((s) => s.name === name);
  if (!style) throw new TokenBuildError(`Missing type style "${name}"`);
  return [
    `font-size: ${style.fontSize};`,
    `line-height: ${style.lineHeight};`,
    `font-weight: ${style.fontWeight};`,
    `letter-spacing: ${style.letterSpacing ?? "0"};`,
  ];
}

export function tokensToCss(tokens: DesignTokens): string {
  const styles = tokens.type.groups.flatMap((g) => g.styles);
  const sizes = tokens.size.tokens;

  const staticVars = [
    ...tokens.spacing.tokens.map((t) => `--${t.name}: ${t.value};`),
    ...sizes.map((t) => `--${t.name}: ${t.value};`),
    ...tokens.duration.tokens.map((t) => `--${t.name}: ${t.value};`),
  ];

  const colorMapping = tokens.color.tokens.map(
    (t) => `${tailwindColorKey(t.name)}: var(--${t.name});`,
  );

  const themeVars = [
    "--spacing: 4px;",
    ...Object.entries(tokens.type.families).map(
      ([family, stack]) => `--font-${family}: ${renameFamilies(stack)};`,
    ),
    ...styles.flatMap(typeLines),
    ...tokens.radius.tokens.map((t) => `--${t.name}: ${t.value};`),
    ...tokens.easing.tokens.map((t) => `--${t.name}: ${t.value};`),
    ...sizes.map((t) => `--spacing-${t.name}: var(--${t.name});`),
  ];

  const utilities = [
    ...tokens.shadow.tokens.map((t) =>
      block(`@utility ${t.name}`, [`box-shadow: var(--${t.name});`]),
    ),
    ...tokens.duration.tokens.map((t) =>
      block(`@utility ${t.name}`, [`transition-duration: var(--${t.name});`]),
    ),
  ];

  const reader = [
    block(
      ".reader",
      ["max-width: var(--reader-measure);", ...readerDeclarations(styles, "reader-body")],
      "  ",
    ),
    block(".reader h1", readerDeclarations(styles, "reader-h1"), "  "),
    block(".reader h2", readerDeclarations(styles, "reader-h2"), "  "),
  ];

  return [
    "/* Generated from design/tokens.json by scripts/build-tokens.ts. Do not edit. */",
    "",
    block(':root,\n[data-theme="light"]', themeLines(tokens, "light")),
    "",
    block('[data-theme="dark"]', themeLines(tokens, "dark")),
    "",
    "@media (prefers-color-scheme: dark) {",
    block(":root:not([data-theme])", themeLines(tokens, "dark"), "  "),
    "}",
    "",
    block(":root", staticVars),
    "",
    block("@theme inline", colorMapping),
    "",
    block("@theme static", themeVars),
    "",
    ...utilities.flatMap((u) => [u, ""]),
    "@layer components {",
    reader.join("\n\n"),
    "}",
    "",
  ].join("\n");
}
