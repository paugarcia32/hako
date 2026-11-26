import type { AccessLevel } from "@hako/schemas";
import type { IconName } from "@hako/ui";

export const levelDescriptions: Record<AccessLevel, string> = {
  read: "Read only",
  add: "Read and add",
  reorganize: "Read, add and reorganize",
};

export const levelNames: Record<AccessLevel, string> = {
  read: "Read",
  add: "Add",
  reorganize: "Reorganize",
};

export const levelIcons: Record<AccessLevel, IconName> = {
  read: "eye",
  add: "plus",
  reorganize: "move",
};

export const levelSummaries: Record<AccessLevel, string> = {
  read: "Search and read items, transcripts and notes. Changes nothing.",
  add: "Read, plus save new items and add notes.",
  reorganize:
    "Add, plus move, tag, archive and merge. Every change can be undone from Agent activity.",
};

export const canDeleteHelp =
  "Lets this key move items to the trash. It can never delete them forever.";
