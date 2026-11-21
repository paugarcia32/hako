const keyLength = 60;

function normalise(text: string): string {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

// Search passages are markdown; the blocks are the text it renders to.
function renderedText(markdown: string): string {
  return markdown
    .replace(/^\s*(?:[-*+]|\d+[.)]|#{1,6}|>)\s+/gm, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|\*|_|`)(?=\S)([^*_`]*?\S)\1/g, "$2");
}

// Index of the first block that holds the start of `passage`, or undefined. A passage that begins
// at the end of one block and runs into the next matches the earlier one.
export function findTextBlock(blocks: string[], passage: string): number | undefined {
  const trimmed = passage.replace(/^(…|\.{3})\s*|\s*(…|\.{3})$/g, "");
  const key = normalise(renderedText(trimmed)).slice(0, keyLength);
  if (!key) return undefined;
  const texts = blocks.map(normalise);
  const whole = texts.findIndex((text) => text.includes(key));
  if (whole >= 0) return whole;
  const spanning = texts.findIndex(
    (text, index) => index + 1 < texts.length && `${text} ${texts[index + 1]}`.includes(key),
  );
  return spanning >= 0 ? spanning : undefined;
}
