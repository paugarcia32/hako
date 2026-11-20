export type NoteRow = {
  id: string;
  itemId: string;
  author: string;
  authorName?: string;
  bodyMd: string;
  indexVersion?: number;
  createdAt: Date;
  updatedAt: Date;
};
