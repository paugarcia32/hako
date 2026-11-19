export const deletionKinds = ["items", "project"] as const;

export type DeletionKind = (typeof deletionKinds)[number];
