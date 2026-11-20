import type { FetchedImage } from "./fetched-image.js";

export type FetchImage = (url: string) => Promise<FetchedImage>;
