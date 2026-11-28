import type { Random } from "./models/random.js";

const syllables = [
  "ka",
  "lo",
  "mi",
  "ren",
  "sa",
  "to",
  "vel",
  "qui",
  "dor",
  "an",
  "es",
  "ul",
  "pra",
  "zen",
  "fi",
  "gor",
  "hu",
  "ny",
  "bro",
  "tes",
];

// Index 0 is the most common word: benches pick their search terms by rank.
export const vocabulary: readonly string[] = Array.from({ length: 6000 }, (_, rank) => {
  let word = "";
  let n = rank + syllables.length;
  while (n > 0) {
    word += syllables[n % syllables.length];
    n = Math.floor(n / syllables.length);
  }
  return word;
});

function word(random: Random): string {
  return vocabulary[random.skewedIndex(vocabulary.length)] ?? "";
}

export function words(random: Random, count: number): string {
  return Array.from({ length: count }, () => word(random)).join(" ");
}

export function title(random: Random): string {
  const text = words(random, random.int(3, 9));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function articleMarkdown(random: Random, wordCount: number): string {
  const blocks: string[] = [];
  let left = wordCount;
  let paragraph = 0;
  while (left > 0) {
    if (paragraph % 6 === 0) blocks.push(`## ${title(random)}`);
    const size = Math.min(left, random.int(40, 140));
    blocks.push(`${words(random, size)}.`);
    left -= size;
    paragraph++;
  }
  return blocks.join("\n\n");
}
