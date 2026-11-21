export type ChunkRecord = {
  id: number;
  itemId: string;
  noteId?: string;
  ord: number;
  text: string;
  headingPath?: string;
  page?: number;
  startSeconds?: number;
};
