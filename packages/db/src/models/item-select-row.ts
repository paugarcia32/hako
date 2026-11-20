import type { items } from "../schema/items.js";

export type ItemSelectRow = {
  item: typeof items.$inferSelect;
  projectName: string | null;
  projectColor: string | null;
  projectIcon: string | null;
  sourceFeedTitle: string | null;
};
