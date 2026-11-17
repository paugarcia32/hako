import type { Repositories } from "./repositories.js";

export type Store = Repositories & {
  transaction<T>(work: (repos: Repositories) => T): T;
};
