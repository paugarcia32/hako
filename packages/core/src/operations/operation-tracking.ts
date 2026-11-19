import { AsyncLocalStorage } from "node:async_hooks";
import type { Operation } from "@hako/schemas";

// Lets the HTTP layer learn which operations a request created without changing service results.
const tracked = new AsyncLocalStorage<Operation[]>();

export function trackOperations<T>(work: () => T): { result: T; operations: Operation[] } {
  const operations: Operation[] = [];
  const result = tracked.run(operations, work);
  return { result, operations };
}

export function reportOperation(operation: Operation): void {
  tracked.getStore()?.push(operation);
}
