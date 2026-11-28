import type { Repositories } from "@hako/db";

// They run inside the action's transaction, so they write through `repos`.
export type JobHooks<T> = {
  onRetry?(payload: T, repos: Repositories): void;
  onCancel?(payload: T, repos: Repositories): void;
  onDismiss?(payload: T, repos: Repositories): void;
};
