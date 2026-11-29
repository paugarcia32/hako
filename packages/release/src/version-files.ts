import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const versionedFiles = [
  "package.json",
  "apps/server/package.json",
  "apps/web/package.json",
  "apps/extension/package.json",
];

const versionField = /("version"\s*:\s*")([^"]*)(")/;

function readField(root: string, file: string): { text: string; version: string } {
  const text = readFileSync(join(root, file), "utf8");
  const version = versionField.exec(text)?.[2];
  if (version === undefined) throw new Error(`${file} has no "version" field`);
  return { text, version };
}

export function readVersion(root: string): string {
  return readField(root, "apps/server/package.json").version;
}

export function writeVersion(root: string, version: string): void {
  const files = versionedFiles.map((file) => ({ file, text: readField(root, file).text }));
  for (const { file, text } of files) {
    writeFileSync(join(root, file), text.replace(versionField, `$1${version}$3`));
  }
}
