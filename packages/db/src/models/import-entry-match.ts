// What Hako had for the entry's URL when the file was read.
export const importEntryMatches = ["new", "existing", "trashed"] as const;
export type ImportEntryMatch = (typeof importEntryMatches)[number];
