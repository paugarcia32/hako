// The first paragraphs of an item's Markdown as plain text, for the detail screen until it has a
// reader.
export function contentPreview(markdown: string | undefined, maxParagraphs = 4): string[] {
  if (!markdown) return [];
  return markdown
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter((block) => block !== "" && !/^(#{1,6}\s|!\[|```|>|\||[-*_]{3,}$)/.test(block))
    .map((block) =>
      block
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/[*_`]+/g, "")
        .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, "• ")
        .replace(/\s*\n\s*/g, " "),
    )
    .slice(0, maxParagraphs);
}
