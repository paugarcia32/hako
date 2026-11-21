import type { ResultFields } from "../models/result-fields.js";
import type { StrategyName } from "../models/strategy-name.js";
import type { StrategyResult } from "../models/strategy-result.js";

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function toResult(via: StrategyName, fields: ResultFields): StrategyResult {
  const contentMd = fields.contentMd?.trim() ?? "";
  const result: StrategyResult = { via, contentMd, wordCount: countWords(contentMd) };
  for (const key of ["title", "description", "siteName", "imageUrl", "faviconUrl"] as const) {
    const value = fields[key]?.replace(/\s+/g, " ").trim();
    if (value) result[key] = value;
  }
  if (fields.kind) result.kind = fields.kind;
  if (fields.durationSeconds !== undefined) result.durationSeconds = fields.durationSeconds;
  return result;
}
