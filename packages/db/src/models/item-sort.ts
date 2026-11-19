export const itemSorts = ["newest", "oldest", "title", "relevance"] as const;
export type ItemSort = (typeof itemSorts)[number];
