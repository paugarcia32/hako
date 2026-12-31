import { Button, EmptyState, ProjectIcon } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { ItemList } from "../components/items/item-list.js";
import { LayoutSwitcher } from "../components/items/layout-switcher.js";
import { SearchBar } from "../components/search/search-bar.js";
import { StatusFilter } from "../components/search/status-filter.js";
import { useCommand, useOverlays } from "../lib/app-context.js";
import { colorToken } from "../lib/smart-view-color.js";
import { projectsQuery } from "../queries/library-queries.js";
import { useItemLayout } from "../queries/use-item-layout.js";

export function ProjectPage() {
  const { projectId } = useParams({ from: "/projects/$projectId" });
  const search = useSearch({ from: "/projects/$projectId" });
  const { status } = search;
  const layout = useItemLayout(search.layout);
  const navigate = useNavigate({ from: "/projects/$projectId" });
  const overlays = useOverlays();
  const projects = useQuery(projectsQuery);
  const project = projects.data?.find((p) => p.id === projectId);

  useCommand({
    id: "edit-project",
    group: "Actions",
    label: "Edit project…",
    icon: "settings",
    run: () => {
      if (project) overlays.openProjectDialog({ mode: "edit", project });
    },
  });
  useCommand({
    id: "delete-project",
    group: "Actions",
    label: "Delete project…",
    icon: "trash",
    run: () => {
      if (project) overlays.openDeleteProject(project);
    },
  });

  if (projects.isSuccess && !project) {
    return (
      <EmptyState
        icon="folder"
        title="Project not found"
        description="It was deleted. Deleted projects wait in the trash."
      />
    );
  }

  return (
    <section>
      <header className="mb-6 flex flex-col gap-4">
        <div className="flex items-start gap-3">
          {project && (
            <ProjectIcon
              icon={project.icon}
              color={colorToken(project.color)}
              size="card"
              className="mt-1"
            />
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h1 className="truncate text-primary text-xl">{project?.name ?? "Project"}</h1>
            {project?.description ? (
              <p className="whitespace-pre-line text-secondary text-sm">{project.description}</p>
            ) : (
              project && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-2 w-fit text-tertiary"
                  onClick={() => overlays.openProjectDialog({ mode: "edit", project })}
                >
                  Add a description
                </Button>
              )
            )}
          </div>
          <div className="flex items-center gap-2">
            {project && (
              <Button
                icon="settings"
                onClick={() => overlays.openProjectDialog({ mode: "edit", project })}
              >
                Edit
              </Button>
            )}
            {layout && (
              <LayoutSwitcher
                value={layout}
                onChange={(next) => void navigate({ search: { ...search, layout: next } })}
              />
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SearchBar />
          <StatusFilter
            value={status}
            onChange={(next) => void navigate({ search: { ...search, status: next } })}
          />
        </div>
      </header>
      {layout && (
        <ItemList
          filter={{ project: projectId, ...(status && { status }) }}
          layout={layout}
          emptyTitle="No items in this project"
          emptyDescription="Pick this project when you save an item, or from an item's detail page."
        />
      )}
    </section>
  );
}
