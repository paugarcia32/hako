import type { Operation } from "@hako/schemas";
import type { MutationOptions } from "@hako/sdk";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { OperationToastOptions } from "../models/operation-toast-options.js";
import { invalidateLibrary } from "./library-queries.js";
import { useOperationToast } from "./use-operation-toast.js";

// With `undoToast`, the operation the server created is shown in a toast with Undo and
// pushed on the Ctrl/Cmd+Z stack.
export function useLibraryMutation<TInput, TResult>(
  mutationFn: (input: TInput, mutation: MutationOptions) => Promise<TResult>,
  undoToast?: OperationToastOptions,
) {
  const queryClient = useQueryClient();
  const operations = useOperationToast();
  return useMutation({
    async mutationFn(input: TInput) {
      let operation: Operation | undefined;
      const result = await mutationFn(input, {
        onOperation: (created) => {
          operation = created;
        },
      });
      if (operation && undoToast) operations.show(operation, undoToast);
      return result;
    },
    onSettled: () => invalidateLibrary(queryClient),
  });
}
