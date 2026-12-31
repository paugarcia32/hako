import { ValidationError } from "../errors.js";
import type { ItemReading } from "./models/item-reading.js";
import type { TextPart } from "./models/text-part.js";
import type { TextRange } from "./models/text-range.js";
import type { TextReading } from "./models/text-reading.js";
import { maxReadingLength, readWindow } from "./read-window.js";

export function readText(
  parts: TextPart[],
  unit: ItemReading["unit"],
  range: TextRange,
): TextReading {
  const count = parts.length;
  if (!parts.some((part) => part.text)) return { kind: "empty" };

  const asked = range.from !== undefined || range.to !== undefined || range.offset !== undefined;
  const from = range.from ?? 1;
  const to = Math.min(range.to ?? (range.from === undefined ? count : from), count);
  if (from < 1 || from > count || to < from) {
    throw new ValidationError(
      "invalid_range",
      `Ask for ${unit}s between 1 and ${count}, with "from" not after "to"`,
      { ...range, count },
    );
  }

  const text = parts
    .slice(from - 1, to)
    .map((part, index) => (unit === "page" ? pageText(part, from + index) : part.text))
    .join("\n\n");
  if (!asked && unit === "section" && count > 1 && text.length > maxReadingLength) {
    const entries = parts.map(({ text: { length }, ...part }, index) => ({
      ...part,
      number: index + 1,
      length,
    }));
    return { kind: "outline", count, length: text.length, entries };
  }
  return { kind: "text", count, length: text.length, from, to, ...readWindow(text, range.offset) };
}

function pageText({ text }: TextPart, page: number): string {
  return text ? `[Page ${page}]\n${text}` : `[Page ${page}: no text found]`;
}
