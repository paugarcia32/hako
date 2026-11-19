import type { ItemRecord, SearchSnippet } from "@hako/db";
import type { ItemGroup } from "./item-group.js";
import type { ItemGroupCount } from "./item-group-count.js";

export type ItemPage = {
  items: ItemRecord[];
  snippets?: Map<string, SearchSnippet[]>;
  itemGroups?: Map<string, ItemGroup>;
  groups?: ItemGroupCount[];
  nextCursor?: string;
};
