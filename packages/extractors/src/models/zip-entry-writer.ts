export type ZipEntryWriter = {
  write: (bytes: Uint8Array) => Promise<void>;
  close: () => Promise<void>;
};
