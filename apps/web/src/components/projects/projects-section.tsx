import { cx, IconButton, Menu, ProjectIcon, SidebarItem, SidebarSection, useFlip } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type DragEvent, useState } from "react";
import { useOverlays } from "../../lib/app-context.js";
import { colorToken } from "../../lib/smart-view-color.js";
import { projectsQuery } from "../../queries/library-queries.js";
import { useProjectOrder } from "../../queries/use-project-order.js";

type Props = { onNewProject(): void };

const dragType = "application/x-hako-project";

export function ProjectsSection({ onNewProject }: Props) {
  const projects = useQuery(projectsQuery);
  const overlays = useOverlays();
  const { ids, move } = useProjectOrder();
  const [dropTarget, setDropTarget] = useState<string>();
  const list = projects.data ?? [];
  const flip = useFlip<HTMLDivElement>(ids.join());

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
      <SidebarItem asChild icon="folder" label="All projects" count={list.length}>
        <Link to="/projects" activeOptions={{ exact: true }} />
      </SidebarItem>
      {projects.isError && <p className="px-2 text-danger text-xs">{projects.error.message}</p>}
      {list.length === 0 && projects.isSuccess && (
        <p className="px-2 text-tertiary text-xs">No projects yet</p>
      )}
      <div ref={flip.containerRef} className="contents">
        {list.map((project, index) => (
          <div
            key={project.id}
            data-flip-id={project.id}
            className={cx(
              "group/row relative rounded-md touch:pr-9",
              dropTarget === project.id && "bg-hover",
            )}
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
            <div className="absolute top-1/2 right-1 -translate-y-1/2 rounded-sm bg-hover opacity-0 focus-within:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100 touch:opacity-100 touch:bg-transparent">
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
      </div>
    </SidebarSection>
  );
}
