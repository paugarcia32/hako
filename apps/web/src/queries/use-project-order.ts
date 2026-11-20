import type { ProjectSummary } from "@hako/schemas";
import { useToast } from "@hako/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { moveId } from "../lib/move-id.js";
import { projectsQuery } from "./library-queries.js";
import { useLibraryMutation } from "./use-library-mutation.js";

// Moves a project to an index of the sidebar order. Optimistic: the lists move at once and a
// failure refetches the server order.
export function useProjectOrder() {
  const projects = useQuery(projectsQuery);
  const queryClient = useQueryClient();
  const toast = useToast();
  const reorder = useLibraryMutation(hako.projects.reorder, {});
  const ids = projects.data?.map((p) => p.id) ?? [];

  function move(id: string, to: number) {
    const next = moveId(ids, id, to);
    if (next.join() === ids.join()) return;
    queryClient.setQueryData<ProjectSummary[]>(projectsQuery.queryKey, (current) =>
      next.flatMap((nextId) => current?.find((p) => p.id === nextId) ?? []),
    );
    reorder.mutate(next, {
      onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
    });
  }

  return { ids, move };
}
