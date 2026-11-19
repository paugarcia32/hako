import type { TagDismissal } from "@hako/db";
import type { TagDuplicateReason } from "@hako/schemas";
import type { DuplicateCandidate } from "./models/duplicate-candidate.js";
import type { TagAliases } from "./models/tag-aliases.js";
import type { TagDuplicatePair } from "./models/tag-duplicate-pair.js";

export const reviewTypoMinLength = 6;

function lettersAndDigits(name: string): string {
  return name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

function normalizedKey(name: string): string {
  return lettersAndDigits(name).replace(/\p{N}+$/u, "");
}

export function aliasIndex(aliases: TagAliases): Map<string, string> {
  const index = new Map<string, string>();
  for (const [canonical, names] of Object.entries(aliases)) {
    for (const name of [canonical, ...names]) index.set(lettersAndDigits(name), canonical);
  }
  return index;
}

function isPlural(a: string, b: string): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return short.length > 0 && (long === `${short}s` || long === `${short}es`);
}

function withinOneEdit(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  let i = 0;
  while (i < short.length && short[i] === long[i]) i++;
  if (short.length === long.length) return short.slice(i + 1) === long.slice(i + 1);
  return short.slice(i) === long.slice(i + 1);
}

// The first rule that holds, in the order alias → normalized → plural → typo.
export function duplicateReason(
  a: string,
  b: string,
  aliases: Map<string, string>,
  typoMinLength = reviewTypoMinLength,
): TagDuplicateReason | undefined {
  const canonical = aliases.get(lettersAndDigits(a));
  if (canonical !== undefined && canonical === aliases.get(lettersAndDigits(b))) return "alias";
  const ka = normalizedKey(a);
  const kb = normalizedKey(b);
  if (ka.length === 0 || kb.length === 0) return undefined;
  if (ka === kb) return "normalized";
  if (isPlural(ka, kb)) return "plural";
  if (ka.length >= typoMinLength && kb.length >= typoMinLength && withinOneEdit(ka, kb)) {
    return "typo";
  }
  return undefined;
}

// The tag both should become: more live items, then confirmed, then older.
function preferred<T extends DuplicateCandidate>(a: T, b: T): number {
  if (a.itemCount !== b.itemCount) return b.itemCount - a.itemCount;
  if (a.status !== b.status) return a.status === "confirmed" ? -1 : 1;
  const age = a.createdAt.getTime() - b.createdAt.getTime();
  if (age !== 0) return age;
  return a.id < b.id ? -1 : 1;
}

export function dismissalKey(a: string, b: string): string {
  return a < b ? `${a} ${b}` : `${b} ${a}`;
}

export function findDuplicates<T extends DuplicateCandidate>(
  tags: T[],
  dismissals: TagDismissal[],
  aliases: TagAliases,
): TagDuplicatePair<T>[] {
  const index = aliasIndex(aliases);
  const dismissed = new Set(dismissals.map((d) => dismissalKey(d.tagAId, d.tagBId)));
  const pairs: TagDuplicatePair<T>[] = [];
  for (const [i, a] of tags.entries()) {
    for (const b of tags.slice(i + 1)) {
      if (dismissed.has(dismissalKey(a.id, b.id))) continue;
      const reason = duplicateReason(a.name, b.name, index);
      if (!reason) continue;
      const [to, from] = preferred(a, b) <= 0 ? [a, b] : [b, a];
      pairs.push({ from, to, reason });
    }
  }
  return pairs.sort((x, y) => preferred(x.to, y.to) || preferred(x.from, y.from));
}
