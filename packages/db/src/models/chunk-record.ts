export type ChunkRecord = {
  id: number;
  itemId: string;
  noteId?: string;
  position: number;
  text: string;
  headingPath?: string;
  page?: number;
  startSeconds?: number;
};
