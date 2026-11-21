import type { AccessLevel } from "@hako/schemas";

export const levelDescriptions: Record<AccessLevel, string> = {
  read: "Read only",
  add: "Read and add",
  reorganize: "Read, add and reorganize",
};
