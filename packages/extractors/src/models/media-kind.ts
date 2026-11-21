export const mediaKinds = ["video", "post"] as const;

export type MediaKind = (typeof mediaKinds)[number];
