export type SaveFileInput = {
  bytes: Uint8Array;
  filename: string;
  projectId?: string;
  tags?: string[];
  note?: string;
};
