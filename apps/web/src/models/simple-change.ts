import type { OperationChange } from "@hako/schemas";

export type SimpleChange = Exclude<
  OperationChange,
  { kind: "fields" | "tags" | "moved" | "note" | "image" }
>;
