import type { OutlineEntry } from "./outline-entry.js";
import type { TextWindow } from "./text-window.js";

export type TextReading =
  | { kind: "empty" }
  | { kind: "outline"; count: number; length: number; entries: OutlineEntry[] }
  | ({ kind: "text"; count: number; length: number; from: number; to: number } & TextWindow);
