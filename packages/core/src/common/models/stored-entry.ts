export type StoredEntry = {
  // The id it belongs to, or `<id>.tmp` for a write that never finished.
  name: string;
  modifiedAt: Date;
};
