import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = join(import.meta.dirname, "..");
const scanned = ["apps/web/src", "packages/ui/src"];
const extensions = [".ts", ".tsx", ".css"];
const generated = new Set(["packages/ui/src/styles/tokens.css"]);
const hexColor = /(?<![\w&])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi;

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
        [...line.matchAll(hexColor)].map(
          (match) => `${relative(root, path)}:${index + 1}  ${match[0]}`,
        ),
      ),
  );

if (problems.length > 0) {
  process.stderr.write(
    `Hard-coded colors found. Use a token from packages/ui/design/tokens.json instead:\n${problems.join("\n")}\n`,
  );
  process.exit(1);
}
