import type { AccessLevel } from "@hako/schemas";

export const levelDescriptions: Record<AccessLevel, string> = {
  read: "Read only",
  add: "Read and add",
  reorganize: "Read, add and reorganize",
};

export const canDeleteHelp =
  "Lets this key move items to the trash. It can never delete them forever.";
