import type { WeightedTerm } from "./weighted-term.js";

export type RelatedItemsQuery = {
  itemId: string;
  terms: WeightedTerm[];
  minTerms: number;
  limit: number;
};
