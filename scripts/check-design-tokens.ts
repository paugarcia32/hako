import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = join(import.meta.dirname, "..");
const scanned = ["apps/web/src", "apps/mobile/src", "packages/ui/src"];
const extensions = [".ts", ".tsx", ".css"];
const generated = new Set([
  "packages/ui/src/styles/tokens.css",
  "packages/ui/src/native/design-tokens.ts",
]);

const palette = [
  "slate",
  "gray",
  "zinc",
  "neutral",
  "stone",
  "red",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green",
  "emerald",
  "teal",
  "cyan",
  "sky",
  "blue",
  "indigo",
  "violet",
  "purple",
  "fuchsia",
  "pink",
  "rose",
].join("|");
const colorUtilities = [
  "bg",
  "text",
  "border",
  "border-[xytrbl]",
  "ring",
  "ring-offset",
  "outline",
  "divide",
  "fill",
  "stroke",
  "from",
  "via",
  "to",
  "decoration",
  "shadow",
  "inset-shadow",
  "accent",
  "caret",
  "placeholder",
].join("|");

const rules = [
  {
    name: "hex color",
    pattern: /(?<![\w&])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi,
  },
  {
    name: "Tailwind default palette",
    pattern: new RegExp(`(?<![a-z0-9])(?:${palette})-(?:50|[1-9]00|950)\\b`, "g"),
  },
  {
    name: "Tailwind black/white",
    pattern: new RegExp(`(?<![\\w-])(?:${colorUtilities})-(?:black|white)\\b`, "g"),
  },
];

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return files(path);
    return extensions.some((ext) => entry.name.endsWith(ext)) ? [path] : [];
  });
}

const problems = scanned
  .flatMap((dir) => files(join(root, dir)))
  .filter((path) => !generated.has(relative(root, path).replaceAll("\\", "/")))
  .flatMap((path) =>
    readFileSync(path, "utf8")
      .split("\n")
      .flatMap((line, index) =>
        rules.flatMap(({ name, pattern }) =>
          [...line.matchAll(pattern)].map(
            (match) => `${relative(root, path)}:${index + 1}  ${match[0]}  (${name})`,
          ),
        ),
      ),
  );

if (problems.length > 0) {
  process.stderr.write(
    `Colors outside the design tokens. Use a token class from packages/ui/README.md, or add a token to packages/ui/design/tokens.json:\n${problems.join("\n")}\n`,
  );
  process.exit(1);
}
