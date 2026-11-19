import type { Operation } from "@hako/schemas";

export type MutationOptions = {
  // Called with the operation the server created, when it created one (for Undo).
  onOperation?(operation: Operation): void;
};
