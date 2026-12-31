import type { MarkdownSection } from "../models/markdown-section.js";
import { fencePattern, headingPattern, toPlainText } from "./split-blocks.js";

export function splitSections(markdown: string): MarkdownSection[] {
  const sections: MarkdownSection[] = [];
  let current: Omit<MarkdownSection, "text"> = { offset: 0 };
  let lines: string[] = [];
  let offset = 0;
  let fence: string | undefined;

  function flush() {
    const text = lines.join("\n").trim();
    if (text) sections.push({ ...current, text });
    lines = [];
  }

  for (const line of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    if (fence) {
      if (line.trimStart().startsWith(fence)) fence = undefined;
    } else {
      fence = line.match(fencePattern)?.[1];
      const heading = fence ? undefined : line.match(headingPattern);
      if (heading?.[1]) {
        flush();
        const title = toPlainText(heading[2] ?? "");
        current = { offset, level: heading[1].length, ...(title && { title }) };
      }
    }
    lines.push(line);
    offset += line.length + 1;
  }
  flush();
  return sections;
}
