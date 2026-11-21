import type { ExportRequest } from "@hako/schemas";
import { useToast } from "@hako/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";

// Exports run in the background and can't be undone, so they confirm with a plain toast.
export function useExportActions() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all(
      ["exports", "jobs"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
    );
  const showError = (err: unknown) => toast.show({ message: errorMessage(err), tone: "danger" });

  const create = useMutation({
    mutationFn: (request: Partial<ExportRequest> & Pick<ExportRequest, "format">) =>
      hako.exports.create(request),
    onSettled: refresh,
  });
  const cancel = useMutation({
    mutationFn: (id: string) => hako.exports.cancel(id),
    onError: showError,
    onSettled: refresh,
  });

  return { create, cancel };
}
