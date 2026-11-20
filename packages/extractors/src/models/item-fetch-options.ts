import type { FetchStep } from "./fetch-step.js";

export type ItemFetchOptions = {
  archiveFallback: boolean;
  progress(step: FetchStep): void;
};
