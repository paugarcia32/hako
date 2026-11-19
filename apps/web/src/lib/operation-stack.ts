import type { Operation } from "@hako/schemas";

const maxOperations = 20;

// The Ctrl/Cmd+Z history of this tab: in memory only, gone after a reload.
export function createOperationStack() {
  let operations: Operation[] = [];

  return {
    push(operation: Operation): void {
      operations = [...operations.filter((o) => o.id !== operation.id), operation].slice(
        -maxOperations,
      );
    },

    pop(): Operation | undefined {
      const last = operations.at(-1);
      operations = operations.slice(0, -1);
      return last;
    },

    remove(id: string): void {
      operations = operations.filter((o) => o.id !== id);
    },

    size(): number {
      return operations.length;
    },
  };
}
