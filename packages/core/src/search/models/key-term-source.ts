// `fields` are what `items_fts` indexes and `documents` what `chunks_fts` does, one per chunk.
export type KeyTermSource = {
  title: string;
  fields: string[];
  documents: string[];
};
