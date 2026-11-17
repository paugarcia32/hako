import { useMutation, useQueryClient } from "@tanstack/react-query";
import { invalidateLibrary } from "./library-queries.js";

export function useLibraryMutation<TInput, TResult>(
  mutationFn: (input: TInput) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => invalidateLibrary(queryClient),
  });
}
