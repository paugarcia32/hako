export const imageSizes = ["original", "card", "thumb"] as const;
export type ImageSize = (typeof imageSizes)[number];
