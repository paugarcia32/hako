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

// What a file item shows where a link shows its site: its kind, and its pages for a PDF.
export function fileDetails(item: ItemSummary): string | undefined {
  if (!item.file) return undefined;
  const label = kindLabels[item.file.kind];
  return item.file.pageCount ? `${label} · ${item.file.pageCount} pages` : label;
}
