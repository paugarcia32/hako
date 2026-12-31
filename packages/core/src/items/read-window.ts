import { ValidationError } from "../errors.js";
import type { TextWindow } from "./models/text-window.js";

export const maxReadingLength = 16_000;

export function readWindow(text: string, offset = 0): TextWindow {
  if (offset > 0 && offset >= text.length) {
    throw new ValidationError("invalid_range", `The offset must be below ${text.length}`, {
      offset,
    });
  }
  const end = windowEnd(text, offset);
  const window: TextWindow = { text: text.slice(offset, end) };
  if (end < text.length) window.nextOffset = end;
  return window;
}

function windowEnd(text: string, start: number): number {
  const end = start + maxReadingLength;
  if (end >= text.length) return text.length;
  const window = text.slice(start, end);
  for (const separator of ["\n\n", "\n", " "]) {
    const found = window.lastIndexOf(separator);
    if (found > maxReadingLength / 2) return start + found + separator.length;
  }
  const cutsPair = /[\uD800-\uDBFF]$/.test(window);
  return cutsPair ? end - 1 : end;
}
