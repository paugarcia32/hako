import type { WeightedTerm } from "@hako/db";
import type { KeyTermSource } from "./models/key-term-source.js";
import type { TermDocuments } from "./models/term-documents.js";

const minTermLength = 3;
const titleWeight = 3;
const maxSourceChars = 20_000;
const candidateTerms = 60;
const keyTermCount = 12;
const maxDocumentShare = 0.05;
// Below this many documents the share above would drop every word of a small library.
const minCommonDocuments = 20;
// Matching a word reads every document it is in, so this bounds the cost of the related query.
const maxTermDocuments = 1000;

const nonWord = /[^\p{L}\p{N}]+/u;
const marks = /\p{M}/gu;
const digitsOnly = /^\p{N}+$/u;

// Split like FTS5's `unicode61 remove_diacritics 2`, so every word is found by `MATCH`.
export function wordsOf(text: string): string[] {
  return text
    .normalize("NFD")
    .replace(marks, "")
    .toLowerCase()
    .split(nonWord)
    .filter((word) => [...word].length >= minTermLength && !digitsOnly.test(word));
}

function termFrequencies({ title, fields, documents }: KeyTermSource): Map<string, number> {
  const counts = new Map<string, number>();
  const add = (word: string, weight: number) => counts.set(word, (counts.get(word) ?? 0) + weight);
  for (const word of wordsOf(title)) add(word, titleWeight);
  let budget = maxSourceChars;
  for (const text of [...fields, ...documents]) {
    if (budget <= 0) break;
    for (const word of wordsOf(text.slice(0, budget))) add(word, 1);
    budget -= text.length;
  }
  return new Map([...counts].sort((a, b) => b[1] - a[1]).slice(0, candidateTerms));
}

function ownDocuments({ title, fields, documents }: KeyTermSource, terms: Set<string>) {
  const counts = new Map<string, number>();
  const count = (words: Iterable<string>) => {
    for (const word of new Set(words)) {
      if (terms.has(word)) counts.set(word, (counts.get(word) ?? 0) + 1);
    }
  };
  count([title, ...fields].flatMap(wordsOf));
  for (const text of documents) count(wordsOf(text));
  return counts;
}

// tf × idf, keeping only words that other documents have and that aren't in most of them.
export function keyTerms(source: KeyTermSource, documents: TermDocuments): WeightedTerm[] {
  const frequencies = termFrequencies(source);
  if (frequencies.size === 0) return [];
  const maxDocuments = Math.min(
    Math.max(documents.total * maxDocumentShare, minCommonDocuments),
    maxTermDocuments,
  );
  const counts = documents.count([...frequencies.keys()], maxDocuments);
  const own = ownDocuments(source, new Set(frequencies.keys()));
  const scored: WeightedTerm[] = [];
  for (const [term, frequency] of frequencies) {
    const withTerm = counts.get(term) ?? 0;
    if (withTerm <= (own.get(term) ?? 0) || withTerm > maxDocuments) continue;
    scored.push({ term, weight: frequency * Math.log(documents.total / withTerm) });
  }
  return scored
    .sort((a, b) => b.weight - a.weight || a.term.localeCompare(b.term))
    .slice(0, keyTermCount);
}
