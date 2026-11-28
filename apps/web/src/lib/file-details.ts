import type { FileKind, ItemSummary } from "@hako/schemas";

const kindLabels: Record<FileKind, string> = {
  pdf: "PDF",
  png: "PNG",
  jpeg: "JPEG",
  webp: "WebP",
  gif: "GIF",
  md: "Markdown",
  txt: "Text",
};

export function fileDetails(item: ItemSummary): string | undefined {
  if (!item.file) return undefined;
  const label = kindLabels[item.file.kind];
  return item.file.pageCount ? `${label} · ${item.file.pageCount} pages` : label;
}
