export type StoredFolder = {
  // The asset id, or `<assetId>.tmp` for a write that never finished.
  name: string;
  modifiedAt: Date;
};
