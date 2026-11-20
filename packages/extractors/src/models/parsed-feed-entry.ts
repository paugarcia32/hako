export type ParsedFeedEntry = {
  guid: string;
  url?: string;
  title: string;
  author?: string;
  summary?: string;
  imageUrl?: string;
  publishedAt?: Date;
};
