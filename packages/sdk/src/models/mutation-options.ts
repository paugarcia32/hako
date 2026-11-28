import type { Operation } from "@hako/schemas";

export type MutationOptions = {
  onOperation?(operation: Operation): void;
};
