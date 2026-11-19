import { tagNameKey } from "@hako/db";
import { aliasIndex, duplicateReason } from "./find-duplicates.js";
import type { DuplicateCandidate } from "./models/duplicate-candidate.js";
import type { TagAliases } from "./models/tag-aliases.js";

export const maxSimilarTags = 3;
// Looser than the review's typo rule: the picker only asks "did you mean", it flags nothing.
const pickerTypoMinLength = 5;

export function findSimilar<T extends DuplicateCandidate>(
  name: string,
  tags: T[],
  aliases: TagAliases,
): T[] {
  const index = aliasIndex(aliases);
  const key = tagNameKey(name);
  const ranked = tags.flatMap((tag) => {
    if (tagNameKey(tag.name) === key) return [{ tag, rank: 0 }];
    return duplicateReason(name, tag.name, index, pickerTypoMinLength) ? [{ tag, rank: 1 }] : [];
  });
  return ranked
    .sort((a, b) => a.rank - b.rank || b.tag.itemCount - a.tag.itemCount)
    .slice(0, maxSimilarTags)
    .map((r) => r.tag);
}
