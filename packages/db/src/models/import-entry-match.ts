export const importEntryMatches = ["new", "existing", "trashed"] as const;
export type ImportEntryMatch = (typeof importEntryMatches)[number];
