import type { ItemRecord, Store } from "@hako/db";
import { keyTerms } from "./key-terms.js";

const minMatchedTerms = 3;
// One shared word says little: an item with fewer key terms is only related through its tags.
const minKeyTerms = 2;

export function relatedItemIds(store: Store, item: ItemRecord, limit: number): string[] {
  const chunks = [
    ...store.chunks.listForItem(item.id),
    ...store.notes.listForItem(item.id).flatMap((note) => store.chunks.listForNote(note.id)),
  ];
  const terms = keyTerms(
    {
      title: item.title,
      // Not the URL or the site name: `https`, `www` and the host say nothing about the topic.
      fields: item.description ? [item.description] : [],
      documents: chunks.map((chunk) =>
        chunk.headingPath ? `${chunk.text} ${chunk.headingPath}` : chunk.text,
      ),
    },
    {
      total: store.search.documentCount(),
      count: (candidates, upTo) => store.search.termDocuments(candidates, upTo),
    },
  );
  return store.search.relatedItemIds({
    itemId: item.id,
    terms: terms.length >= minKeyTerms ? terms : [],
    minTerms: Math.min(minMatchedTerms, terms.length),
    limit,
  });
}
