export type SaveFileInput = {
  bytes: Uint8Array;
  filename: string;
  projectId?: string;
  tags?: string[];
  // See `attachNote`: the user's note, or an agent's when an API key uploads.
  note?: string;
};
