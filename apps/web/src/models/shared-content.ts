import type { SharedText } from "./shared-text.js";

export type SharedContent = SharedText & { files: File[] };
