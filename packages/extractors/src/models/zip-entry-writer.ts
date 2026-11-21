// One file of the zip written piece by piece, so it never has to be in memory whole.
export type ZipEntryWriter = {
  write: (bytes: Uint8Array) => Promise<void>;
  close: () => Promise<void>;
};
