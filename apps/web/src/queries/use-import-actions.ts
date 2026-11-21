import { useToast } from "@hako/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { useLibraryMutation } from "./use-library-mutation.js";

// Imports start, cancel and retry in the background; only trashing the imported items is undoable.
export function useImportActions(id: string) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all(
      ["imports", "jobs"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
    );
  const showError = (err: unknown) => toast.show({ message: errorMessage(err), tone: "danger" });

  const cancel = useMutation({
    mutationFn: () => hako.imports.cancel(id),
    onError: showError,
    onSettled: refresh,
  });
  const retryFailed = useMutation({
    mutationFn: () => hako.imports.retryFailed(id),
    onSuccess: ({ retried }) =>
      toast.show({ message: `Retrying ${retried} ${retried === 1 ? "fetch" : "fetches"}` }),
    onError: showError,
    onSettled: refresh,
  });
  const trashItems = useLibraryMutation(
    (_: undefined, mutation) => hako.imports.trashItems(id, mutation),
    { openTrash: true },
  );

  return { cancel, retryFailed, trashItems, refresh };
}
