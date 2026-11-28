import { extensionsOfKind, type FileKind } from "@hako/schemas";

export function titleFromFileName(filename: string): string {
  const base = filename.split(/[/\\]/).at(-1) ?? filename;
  const title = base.replace(/\.[^.]+$/, "").trim();
  return title || "Untitled file";
}

export function downloadName(title: string, kind: FileKind): string {
  const name = title.replace(/[/\\]/g, "-").trim() || "file";
  const known = extensionsOfKind[kind];
  const extension = name.toLowerCase().split(".").at(-1);
  if (name.includes(".") && extension !== undefined && known.includes(extension)) return name;
  return `${name}.${known[0]}`;
}

export function filenameFromUrl(url: string): string {
  try {
    const segment = new URL(url).pathname.split("/").filter(Boolean).at(-1);
    return segment ? decodeURIComponent(segment) : "file";
  } catch {
    return "file";
  }
}
