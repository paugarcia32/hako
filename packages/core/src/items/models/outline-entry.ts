import type { TextPart } from "./text-part.js";

export type OutlineEntry = Omit<TextPart, "text"> & { number: number; length: number };
