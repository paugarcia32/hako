import type { ParsedEntry } from "../models/parsed-entry.js";

export function urlListLines(text: string): string[] {
  return text
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));
}

export function parseUrlList(text: string): ParsedEntry[] {
  return urlListLines(text).map((url) => ({ url, tags: [], folders: [], dropped: {} }));
}
