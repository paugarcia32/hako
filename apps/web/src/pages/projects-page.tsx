import { Button, cx, EmptyState, Icon, IconButton, Menu, ProjectIcon, Skeleton } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type DragEvent, useState } from "react";
import { useOverlays } from "../lib/app-context.js";
import { dayLabel } from "../lib/day-label.js";
import { errorMessage } from "../lib/error-message.js";
import { formatCount } from "../lib/format.js";
import { projectsSummary, trashNote } from "../lib/project-labels.js";
import { colorToken } from "../lib/smart-view-color.js";
import type { ProjectRowProps } from "../models/project-row-props.js";
import { projectsQuery, settingsQuery } from "../queries/library-queries.js";
import { useProjectOrder } from "../queries/use-project-order.js";

const dragType = "application/x-hako-project";
const grid =
  "grid items-center gap-x-4 grid-cols-[16px_minmax(0,1fr)_56px_96px] @xl:grid-cols-[16px_minmax(140px,180px)_minmax(0,1fr)_56px_88px_96px] @3xl:grid-cols-[16px_minmax(140px,180px)_minmax(0,1fr)_56px_56px_64px_88px_96px]";
const number = "text-right text-secondary text-sm tabular-nums";
const reveal =
  "invisible group-focus-within/row:visible group-hover/row:visible has-aria-expanded:visible touch:visible";

function ProjectRow({
  project,
  index,
  last,
  dropTarget,
  onMove,
  onDragTarget,
  onDropOn,
}: ProjectRowProps) {
  const overlays = useOverlays();
  const edit = () => overlays.openProjectDialog({ mode: "edit", project });
  return (
    <tr
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData(dragType, project.id);
        event.dataTransfer.effectAllowed = "move";
      }}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes(dragType)) return;
        event.preventDefault();
        onDragTarget(true);
      }}
      onDragLeave={() => onDragTarget(false)}
      onDrop={onDropOn}
      className={cx(
        grid,
        "group/row min-h-row-height rounded-md px-3 py-2 transition-colors duration-fast ease-out hover:bg-hover",
        dropTarget && "bg-hover",
      )}
    >
      <td
        aria-hidden
        title="Drag to reorder"
        className={cx("inline-flex cursor-grab text-tertiary", reveal)}
      >
        <Icon name="drag" size="button" />
      </td>
      <td className="min-w-0">
        <Link
          to="/projects/$projectId"
          params={{ projectId: project.id }}
          className="inline-flex max-w-full items-center gap-2 text-primary text-sm-medium no-underline hover:underline"
        >
          <ProjectIcon icon={project.icon} color={colorToken(project.color)} />
          <span className="truncate">{project.name}</span>
        </Link>
      </td>
      <td className="hidden min-w-0 @xl:block">
        {project.description ? (
          <span className="line-clamp-2 text-secondary text-sm">{project.description}</span>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            icon="plus"
            className="-ml-2 font-normal text-tertiary"
            onClick={() =>
              overlays.openProjectDialog({ mode: "edit", project, focus: "description" })
            }
          >
            Add a description
          </Button>
        )}
      </td>
      <td className={number}>{formatCount(project.counts.inbox)}</td>
      <td className={cx(number, "hidden @3xl:block")}>{formatCount(project.counts.read)}</td>
      <td className={cx(number, "hidden @3xl:block")}>{formatCount(project.counts.archived)}</td>
      <td className="hidden whitespace-nowrap text-tertiary text-xs @xl:block">
        {dayLabel(project.lastItemAt)}
      </td>
      <td className={reveal}>
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="sm" onClick={edit}>
            Edit
          </Button>
          <Menu
            align="end"
            trigger={
              <IconButton icon="more" label={`More actions for ${project.name}`} size="sm" />
            }
            items={[
              { label: "Edit project…", icon: "edit", onSelect: edit },
              {
                label: "Move up",
                icon: "chevronUp",
                disabled: index === 0,
                onSelect: () => onMove(index - 1),
              },
              {
                label: "Move down",
                icon: "chevronDown",
                disabled: last,
                onSelect: () => onMove(index + 1),
              },
              { type: "separator" },
              {
                label: "Delete project…",
                icon: "trash",
                danger: true,
                onSelect: () => overlays.openDeleteProject(project),
              },
            ]}
          />
        </div>
      </td>
    </tr>
  );
}

export function ProjectsPage() {
  const projects = useQuery(projectsQuery);
  const settings = useQuery(settingsQuery);
  const overlays = useOverlays();
  const { ids, move } = useProjectOrder();
  const [dropTarget, setDropTarget] = useState<string>();
  const newProject = () => overlays.openProjectDialog({ mode: "create" });

  function dropOn(event: DragEvent, targetId: string) {
    event.preventDefault();
    setDropTarget(undefined);
    const id = event.dataTransfer.getData(dragType);
    if (id) move(id, ids.indexOf(targetId));
  }

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-baseline gap-3">
            <h1 className="truncate text-primary text-xl">Projects</h1>
            {projects.isSuccess && (
              <span className="shrink-0 text-base text-tertiary">
                {projectsSummary(projects.data)}
              </span>
            )}
          </div>
          <p className="max-w-2xl text-base text-secondary">
            Projects say what an item is for. Agents read each description to choose where to save.
          </p>
        </div>
        <Button variant="primary" icon="plus" onClick={newProject}>
          New project
        </Button>
      </header>

      {projects.isPending ? (
        <Skeleton variant="row" count={5} />
      ) : projects.isError ? (
        <EmptyState
          icon="alert"
          title="Couldn't load projects"
          description={errorMessage(projects.error)}
        />
      ) : projects.data.length === 0 ? (
        <EmptyState
          icon="folder"
          title="No projects yet"
          description="Group items by what they're for. Agents use the descriptions to file things."
          action={
            <Button icon="plus" onClick={newProject}>
              New project
            </Button>
          }
        />
      ) : (
        <div className="@container">
          <table aria-label="All projects" className="block w-full text-left">
            <thead className="block">
              <tr className={cx(grid, "border-b px-3 py-2 text-tertiary text-xs-medium")}>
                <th scope="col">
                  <span className="sr-only">Reorder</span>
                </th>
                <th scope="col" className="text-left font-medium">
                  Project
                </th>
                <th scope="col" className="hidden text-left font-medium @xl:block">
                  Description
                </th>
                <th scope="col" className="text-right font-medium">
                  Inbox
                </th>
                <th scope="col" className="hidden text-right font-medium @3xl:block">
                  Read
                </th>
                <th scope="col" className="hidden text-right font-medium @3xl:block">
                  Archived
                </th>
                <th scope="col" className="hidden text-left font-medium @xl:block">
                  Last added
                </th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="block">
              {projects.data.map((project, index) => (
                <ProjectRow
                  key={project.id}
                  project={project}
                  index={index}
                  last={index === projects.data.length - 1}
                  dropTarget={dropTarget === project.id}
                  onMove={(to) => move(project.id, to)}
                  onDragTarget={(over) => setDropTarget(over ? project.id : undefined)}
                  onDropOn={(event) => dropOn(event, project.id)}
                />
              ))}
            </tbody>
          </table>
          <div className="mx-3 mt-4 flex flex-wrap justify-between gap-x-4 gap-y-2 text-tertiary text-xs">
            <span>Drag to reorder. The sidebar uses the same order.</span>
            <span>{trashNote(settings.data?.trashRetentionDays)}</span>
          </div>
        </div>
      )}
    </section>
  );
}
