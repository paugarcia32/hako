import type { Store } from "./store.js";

export type LibraryStores = {
  forUser(userId: string): Store;
  all: Store;
};
