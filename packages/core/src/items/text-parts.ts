import type { FileTextPage, ItemRecord, ItemTranscriptRecord, Store } from "@hako/db";
import { splitSections } from "@hako/extractors";
import { transcriptToMarkdown } from "../search/transcript-markdown.js";
import type { TextPart } from "./models/text-part.js";

export function textPartsOf(
  store: Pick<Store, "fileText" | "itemContent" | "itemTranscripts">,
  item: ItemRecord,
): TextPart[] {
  if (item.file) {
    const pages = store.fileText.listForAsset(item.file.id);
    if (item.file.kind === "pdf") return pdfParts(pages, item.file.pageCount);
    return markdownParts(pages.map((page) => page.text).join("\n\n"));
  }
  const content = store.itemContent.find(item.id);
  const transcript = store.itemTranscripts.find(item.id);
  return [
    ...(content ? markdownParts(content.contentMd) : []),
    ...(transcript ? transcriptParts(transcript) : []),
  ];
}

function markdownParts(markdown: string): TextPart[] {
  return splitSections(markdown).map(({ offset: _, ...section }) => section);
}

function transcriptParts(transcript: ItemTranscriptRecord): TextPart[] {
  const { markdown, segmentStarts } = transcriptToMarkdown(transcript);
  return splitSections(markdown).map(({ offset, title = "Transcript", ...section }) => {
    const start = segmentStarts.find((segment) => segment.offset >= offset)?.start;
    return { ...section, title, ...(start !== undefined && { startSeconds: start }) };
  });
}

function pdfParts(pages: FileTextPage[], pageCount = pages.at(-1)?.page ?? 0): TextPart[] {
  const textByPage = new Map(pages.map(({ page, text }) => [page, text.trim()]));
  return Array.from({ length: pageCount }, (_, index) => ({
    text: textByPage.get(index + 1) ?? "",
  }));
}
