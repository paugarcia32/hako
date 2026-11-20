import type { ProjectSummary } from "@hako/schemas";
import {
  Button,
  cx,
  EmptyState,
  Icon,
  IconButton,
  Menu,
  ProjectIcon,
  Skeleton,
  Tooltip,
} from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type DragEvent, useState } from "react";
import { useOverlays } from "../lib/app-context.js";
import { errorMessage } from "../lib/error-message.js";
import { formatRowDate } from "../lib/format.js";
import { colorToken } from "../lib/smart-view-color.js";
import { projectsQuery, settingsQuery } from "../queries/library-queries.js";
import { useProjectOrder } from "../queries/use-project-order.js";

type RowProps = {
  project: ProjectSummary;
  index: number;
  last: boolean;
  dropTarget: boolean;
  onMove(to: number): void;
  onDragTarget(over: boolean): void;
  onDropOn(event: DragEvent): void;
};

const dragType = "application/x-hako-project";
const cell = "px-3 py-2.5 align-middle";
const countCell = `${cell} w-20 text-right tabular-nums`;

function Count({ n }: { n: number }) {
  return <span className={n === 0 ? "text-faint" : "text-secondary"}>{n}</span>;
}

function ProjectRow({
  project,
  index,
  last,
  dropTarget,
  onMove,
  onDragTarget,
  onDropOn,
}: RowProps) {
  const overlays = useOverlays();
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
        "group/row border-b transition-colors duration-fast ease-out last:border-b-0 hover:bg-hover",
        dropTarget && "bg-hover",
      )}
    >
      <td className={`${cell} w-8 pr-0`}>
        <span
          aria-hidden
          className="inline-flex cursor-grab text-faint group-hover/row:text-tertiary"
        >
          <Icon name="drag" size="nav" />
        </span>
      </td>
      <td className={`${cell} min-w-0`}>
        <div className="flex min-w-0 flex-col gap-0.5">
          <Link
            to="/projects/$projectId"
            params={{ projectId: project.id }}
            className="flex min-w-0 items-center gap-2 text-primary text-sm-medium no-underline hover:underline"
          >
            <ProjectIcon icon={project.icon} color={colorToken(project.color)} />
            <span className="truncate">{project.name}</span>
          </Link>
          {project.description ? (
            <p className="line-clamp-2 pl-5.5 text-secondary text-xs">{project.description}</p>
          ) : (
            <p className="flex items-center gap-1 pl-5.5 text-warning text-xs">
              <Icon name="warning" size="nav" />
              No description: agents won't know when to use it.
            </p>
          )}
        </div>
      </td>
      <td className={countCell}>
        <Count n={project.counts.inbox} />
      </td>
      <td className={countCell}>
        <Count n={project.counts.read} />
      </td>
      <td className={countCell}>
        <Count n={project.counts.archived} />
      </td>
      <td className={`${cell} hidden w-28 text-right text-tertiary text-xs sm:table-cell`}>
        {project.lastItemAt ? formatRowDate(project.lastItemAt) : "–"}
      </td>
      <td className={`${cell} w-10 pl-0`}>
        <Menu
          align="end"
          trigger={<IconButton icon="more" label={`Project ${project.name} actions`} size="sm" />}
          items={[
            {
              label: "Edit…",
              onSelect: () => overlays.openProjectDialog({ mode: "edit", project }),
            },
            { label: "Move up", disabled: index === 0, onSelect: () => onMove(index - 1) },
            { label: "Move down", disabled: last, onSelect: () => onMove(index + 1) },
            { type: "separator" },
            {
              label: "Delete…",
              icon: "trash",
              danger: true,
              onSelect: () => overlays.openDeleteProject(project),
            },
          ]}
        />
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
  const retention = settings.data?.trashRetentionDays;

  function dropOn(event: DragEvent, targetId: string) {
    event.preventDefault();
    setDropTarget(undefined);
    const id = event.dataTransfer.getData(dragType);
    if (id) move(id, ids.indexOf(targetId));
  }

  return (
    <section className="flex flex-col gap-6">
      <header className="flex items-center gap-3">
        <h1 className="min-w-0 flex-1 truncate text-primary text-xl">Projects</h1>
        <Button
          variant="primary"
          icon="plus"
          onClick={() => overlays.openProjectDialog({ mode: "create" })}
        >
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
            <Button icon="plus" onClick={() => overlays.openProjectDialog({ mode: "create" })}>
              New project
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full table-fixed border-collapse text-sm">
            <thead>
              <tr className="border-b text-left text-tertiary text-xs-medium">
                <th className={`${cell} w-8 pr-0`}>
                  <span className="sr-only">Drag to reorder</span>
                </th>
                <th className={cell}>Project</th>
                <th className={`${countCell} font-normal`}>Inbox</th>
                <th className={`${countCell} font-normal`}>Read</th>
                <th className={`${countCell} font-normal`}>Archived</th>
                <th className={`${cell} hidden w-28 text-right font-normal sm:table-cell`}>
                  <Tooltip label="When the newest item was saved">
                    <span>Last item</span>
                  </Tooltip>
                </th>
                <th className={`${cell} w-10 pl-0`}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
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
        </div>
      )}

      <p className="text-tertiary text-xs">
        This is the order of the sidebar: drag a row or use its menu to move it. Deleted projects go
        to the trash
        {typeof retention === "number" ? ` for ${retention} days` : ""}, where you can restore them.
      </p>
    </section>
  );
}
