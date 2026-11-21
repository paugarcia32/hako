import type { OperationChange } from "@hako/schemas";

// Changes shown as one line of text.
export type SimpleChange = Exclude<
  OperationChange,
  { kind: "fields" | "tags" | "moved" | "note" | "image" }
>;
