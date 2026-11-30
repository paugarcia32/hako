export type TermDocuments = {
  total: number;
  // Counts may stop past `upTo`: a word in more documents is dropped whatever its exact count.
  count(terms: string[], upTo: number): Map<string, number>;
};
