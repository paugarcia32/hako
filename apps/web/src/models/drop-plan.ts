export type SkippedFile = { file: File; reason: "unsupported" | "too-large" };

export type DropPlan = {
  // Bookmark exports go to Import instead of being saved.
  importFile?: File;
  uploads: File[];
  skipped: SkippedFile[];
};
