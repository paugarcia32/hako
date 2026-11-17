export type ItemContentRecord = {
  itemId: string;
  contentMd: string;
  wordCount: number;
  extractedAt: Date;
  indexVersion?: number;
};
