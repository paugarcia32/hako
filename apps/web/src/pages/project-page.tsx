import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { ItemList } from "../components/item-list.js";
import { PageHeader } from "../components/page-header.js";
import { StatusFilter } from "../components/status-filter.js";
import { projectsQuery } from "../queries/library-queries.js";

export function ProjectPage() {
  const { projectId } = useParams({ from: "/projects/$projectId" });
  const { status } = useSearch({ from: "/projects/$projectId" });
  const navigate = useNavigate({ from: "/projects/$projectId" });
  const project = useQuery(projectsQuery).data?.find((p) => p.id === projectId);

  return (
    <section>
      <PageHeader
        title={project?.name ?? "Project"}
        subtitle={project?.description}
        filters={
          <StatusFilter
            value={status}
            onChange={(next) => void navigate({ search: { status: next } })}
          />
        }
      />
      <ItemList
        filter={{ project: projectId, ...(status && { status }) }}
        emptyTitle="No items in this project"
        emptyDescription="Pick this project when you save an item, or from an item's detail page."
      />
    </section>
  );
}
