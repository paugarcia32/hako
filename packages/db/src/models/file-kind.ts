export const fileKinds = ["pdf", "png", "jpeg", "webp", "gif", "md", "txt"] as const;
export type FileKind = (typeof fileKinds)[number];
