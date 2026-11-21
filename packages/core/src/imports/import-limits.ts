export const maxImportEntries = 50_000;
export const importChunkSize = 100;
export const importSampleSize = 10;
export const importTopTags = 20;
// An import left in the preview this long is cancelled, which frees its file.
export const staleReadyImportMs = 24 * 60 * 60 * 1000;
export const importEntriesRetentionMs = 30 * 24 * 60 * 60 * 1000;
export const cleanupImportsIntervalMs = 6 * 60 * 60 * 1000;
