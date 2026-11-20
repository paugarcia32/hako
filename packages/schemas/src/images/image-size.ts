import { z } from "zod";

export const imageSizes = ["original", "card", "thumb"] as const;
export const ImageSize = z.enum(imageSizes);
export type ImageSize = z.infer<typeof ImageSize>;
