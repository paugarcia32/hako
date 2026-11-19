export const deletionKinds = ["items"] as const;

export type DeletionKind = (typeof deletionKinds)[number];
