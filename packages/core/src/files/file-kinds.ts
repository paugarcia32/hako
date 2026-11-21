import { extensionsOfKind, type FileKind } from "@hako/schemas";

// The name without its extension, as a first title.
export function titleFromFileName(filename: string): string {
  const base = filename.split(/[/\\]/).at(-1) ?? filename;
  const title = base.replace(/\.[^.]+$/, "").trim();
  return title || "Untitled file";
}

// The name a download gets: the item's title, with the kind's extension unless it already has it.
export function downloadName(title: string, kind: FileKind): string {
  const name = title.replace(/[/\\]/g, "-").trim() || "file";
  const known = extensionsOfKind[kind];
  const extension = name.toLowerCase().split(".").at(-1);
  if (name.includes(".") && extension !== undefined && known.includes(extension)) return name;
  return `${name}.${known[0]}`;
}

// The last path segment of a URL, decoded: the name a file is known by when it's saved from one.
export function filenameFromUrl(url: string): string {
  try {
    const segment = new URL(url).pathname.split("/").filter(Boolean).at(-1);
    return segment ? decodeURIComponent(segment) : "file";
  } catch {
    return "file";
  }
}
