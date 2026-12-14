import type { HakoClient } from "@hako/sdk";
import { queryOptions } from "@tanstack/react-query";

export function projectsQuery(hako: HakoClient) {
  return queryOptions({
    queryKey: ["projects"],
    queryFn: ({ signal }) => hako.projects.list(signal),
  });
}
