import type { ProjectSummary } from "@hako/schemas";
import { cx, IconButton, Menu, ProjectIcon, SidebarItem, SidebarSection, useToast } from "@hako/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type DragEvent, useState } from "react";
import { useOverlays } from "../lib/app-context.js";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { moveId } from "../lib/move-id.js";
import { colorToken } from "../lib/smart-view-color.js";
import { projectsQuery } from "../queries/library-queries.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";

type Props = { onNewProject(): void };

const dragType = "application/x-hako-project";

export function ProjectsSection({ onNewProject }: Props) {
  const projects = useQuery(projectsQuery);
  const queryClient = useQueryClient();
  const overlays = useOverlays();
  const toast = useToast();
  const reorder = useLibraryMutation(hako.projects.reorder, {});
  const [dropTarget, setDropTarget] = useState<string>();
  const list = projects.data ?? [];
  const ids = list.map((p) => p.id);

  function move(id: string, to: number) {
    const next = moveId(ids, id, to);
    if (next.join() === ids.join()) return;
    // Optimistic: the list moves at once; a failure refetches the server order.
    queryClient.setQueryData<ProjectSummary[]>(projectsQuery.queryKey, (current) =>
      next.flatMap((nextId) => current?.find((p) => p.id === nextId) ?? []),
    );
    reorder.mutate(next, {
      onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
    });
  }

  function handleDrop(event: DragEvent, targetId: string) {
    event.preventDefault();
    setDropTarget(undefined);
    const id = event.dataTransfer.getData(dragType);
    if (id) move(id, ids.indexOf(targetId));
  }

  return (
    <SidebarSection
      label="Projects"
      action={<IconButton icon="plus" label="New project" size="sm" onClick={onNewProject} />}
    >
      {projects.isError && <p className="px-2 text-danger text-xs">{projects.error.message}</p>}
      {list.length === 0 && projects.isSuccess && (
        <p className="px-2 text-tertiary text-xs">No projects yet</p>
      )}
      {list.map((project, index) => (
        <div
          key={project.id}
          className={cx("group/row relative rounded-md", dropTarget === project.id && "bg-hover")}
        >
          <SidebarItem
            asChild
            leading={<ProjectIcon icon={project.icon} color={colorToken(project.color)} />}
            label={project.name}
            count={project.itemCount}
          >
            <Link
              to="/projects/$projectId"
              params={{ projectId: project.id }}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.setData(dragType, project.id);
                event.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(event) => {
                if (!event.dataTransfer.types.includes(dragType)) return;
                event.preventDefault();
                setDropTarget(project.id);
              }}
              onDragLeave={() => setDropTarget(undefined)}
              onDrop={(event) => handleDrop(event, project.id)}
            />
          </SidebarItem>
          <div className="absolute top-1/2 right-1 -translate-y-1/2 rounded-sm bg-hover opacity-0 focus-within:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100">
            <Menu
              align="end"
              trigger={
                <IconButton icon="more" label={`Project ${project.name} actions`} size="sm" />
              }
              items={[
                {
                  label: "Edit…",
                  onSelect: () => overlays.openProjectDialog({ mode: "edit", project }),
                },
                {
                  label: "Move up",
                  disabled: index === 0,
                  onSelect: () => move(project.id, index - 1),
                },
                {
                  label: "Move down",
                  disabled: index === ids.length - 1,
                  onSelect: () => move(project.id, index + 1),
                },
                { type: "separator" },
                {
                  label: "Delete…",
                  icon: "trash",
                  danger: true,
                  onSelect: () => overlays.openDeleteProject(project),
                },
              ]}
            />
          </div>
        </div>
      ))}
    </SidebarSection>
  );
}
