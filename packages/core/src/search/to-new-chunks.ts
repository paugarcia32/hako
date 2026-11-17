import type { NewChunk } from "@hako/db";
import { chunkMarkdown } from "@hako/extractors";

export const headingSeparator = " › ";

export function toNewChunks(contentMd: string): NewChunk[] {
  return chunkMarkdown(contentMd).map(({ text, headingPath }) =>
    headingPath.length > 0 ? { text, headingPath: headingPath.join(headingSeparator) } : { text },
  );
}
