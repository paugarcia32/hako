import type { NewId } from "./new-id.js";

export type SeedItemsContext = {
  start: Date;
  projectIds: string[];
  tagIds: string[];
  newId: NewId;
  report: (message: string) => void;
};
