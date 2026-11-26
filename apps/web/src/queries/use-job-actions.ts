import type { Job } from "@hako/schemas";
import { useToast } from "@hako/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { useLibraryMutation } from "./use-library-mutation.js";

function retryingMessage(count: number): string {
  return `Retrying ${count} ${count === 1 ? "job" : "jobs"}`;
}

// Job actions are not undoable, so they confirm with a plain toast instead of Undo.
export function useJobActions() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const showError = (err: unknown) => toast.show({ message: errorMessage(err), tone: "danger" });
  const refreshJobs = () => queryClient.invalidateQueries({ queryKey: ["jobs"] });

  const retry = useLibraryMutation((id: string, mutation) => hako.jobs.retry(id, mutation));
  const retryFailed = useLibraryMutation((type: string | undefined, mutation) =>
    hako.jobs.retryFailed(type, mutation),
  );
  const cancel = useLibraryMutation((id: string, mutation) => hako.jobs.cancel(id, mutation));
  const dismiss = useLibraryMutation((id: string, mutation) => hako.jobs.dismiss(id, mutation));

  return {
    retry(job: Job) {
      retry.mutate(job.id, {
        onSuccess: () => toast.show({ message: retryingMessage(1) }),
        onError: showError,
        onSettled: refreshJobs,
      });
    },
    retryFailed(type?: string) {
      retryFailed.mutate(type, {
        onSuccess: ({ retried }) => toast.show({ message: retryingMessage(retried) }),
        onError: showError,
        onSettled: refreshJobs,
      });
    },
    cancel(job: Job) {
      cancel.mutate(job.id, { onError: showError, onSettled: refreshJobs });
    },
    dismiss(job: Job) {
      dismiss.mutate(job.id, { onError: showError, onSettled: refreshJobs });
    },
    openTarget(job: Job) {
      if (job.target.kind === "item" && job.target.id) {
        void navigate({ to: "/items/$itemId", params: { itemId: job.target.id }, search: {} });
      }
      if (job.target.kind === "import" && job.target.id) {
        void navigate({
          to: "/settings/import",
          search: { tab: "history", import: job.target.id },
        });
      }
    },
    retryingFailed: retryFailed.isPending,
  };
}
