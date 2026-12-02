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
  useFlip,
} from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from "react";
import { useOverlays } from "../lib/app-context.js";
import { dayLabel } from "../lib/day-label.js";
import { dropIndex, shiftFor } from "../lib/drag-reorder.js";
import { errorMessage } from "../lib/error-message.js";
import { formatCount } from "../lib/format.js";
import { moveId } from "../lib/move-id.js";
import { projectsSummary, trashNote } from "../lib/project-labels.js";
import { colorToken } from "../lib/smart-view-color.js";
import type { ProjectDrag } from "../models/project-drag.js";
import type { ProjectPick } from "../models/project-pick.js";
import type { ProjectRowProps } from "../models/project-row-props.js";
import { projectsQuery, settingsQuery } from "../queries/library-queries.js";
import { useProjectOrder } from "../queries/use-project-order.js";

const grid =
  "grid items-center gap-x-4 grid-cols-[16px_minmax(0,1fr)_56px_96px] @xl:grid-cols-[16px_minmax(140px,180px)_minmax(0,1fr)_56px_88px_96px] @3xl:grid-cols-[16px_minmax(140px,180px)_minmax(0,1fr)_56px_56px_64px_88px_96px]";
const number = "text-right text-secondary text-sm tabular-nums";
const reveal =
  "invisible group-focus-within/row:visible group-hover/row:visible has-aria-expanded:visible touch:visible";

function ProjectRow({
  project,
  index,
  last,
  lifted,
  offset,
  dragging,
  onMove,
  onHandlePointerDown,
  onHandlePointerMove,
  onHandlePointerUp,
  onHandleKeyDown,
}: ProjectRowProps) {
  const overlays = useOverlays();
  const edit = () => overlays.openProjectDialog({ mode: "edit", project });
  return (
    <tr
      data-flip-id={project.id}
      style={offset ? { transform: `translateY(${offset}px)` } : undefined}
      className={cx(
        grid,
        "group/row relative min-h-row-height rounded-md px-3 py-2 hover:bg-hover",
        dragging && !lifted
          ? "transition-transform duration-base ease-out"
          : "transition-[background-color,box-shadow] duration-fast ease-out",
        lifted &&
          "z-10 bg-surface shadow-float inset-ring inset-ring-(--border-strong) hover:bg-surface",
      )}
    >
      <td
        className={cx(
          "inline-flex transition-opacity duration-fast ease-out",
          !lifted &&
            "opacity-0 focus-within:opacity-100 group-hover/row:opacity-100 touch:opacity-100",
        )}
      >
        <button
          type="button"
          data-reorder-handle
          aria-label={`Reorder ${project.name}`}
          title="Drag to reorder"
          className="inline-flex cursor-grab touch-none rounded-sm text-tertiary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring active:cursor-grabbing"
          onPointerDown={onHandlePointerDown}
          onPointerMove={onHandlePointerMove}
          onPointerUp={onHandlePointerUp}
          onPointerCancel={onHandlePointerUp}
          onKeyDown={onHandleKeyDown}
        >
          <Icon name="drag" size="button" />
        </button>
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
  const [drag, setDrag] = useState<ProjectDrag>();
  const [pick, setPick] = useState<ProjectPick>();
  const [announcement, setAnnouncement] = useState("");
  const [drops, setDrops] = useState(0);
  const focusAfterMove = useRef<string>(undefined);
  const newProject = () => overlays.openProjectDialog({ mode: "create" });
  const order = pick ? moveId(ids, pick.id, pick.at) : ids;
  const byId = new Map(projects.data?.map((project) => [project.id, project]));
  const rows = order.flatMap((id) => byId.get(id) ?? []);
  const flip = useFlip<HTMLTableSectionElement>(`${order.join()} ${drops}`);

  useLayoutEffect(() => {
    const id = focusAfterMove.current;
    if (!id) return;
    focusAfterMove.current = undefined;
    flip.containerRef.current
      ?.querySelector<HTMLElement>(`[data-flip-id="${id}"] [data-reorder-handle]`)
      ?.focus();
  });

  function moveTo(project: ProjectSummary, to: number) {
    focusAfterMove.current = project.id;
    move(project.id, to);
  }

  function startDrag(
    event: PointerEvent<HTMLButtonElement>,
    project: ProjectSummary,
    index: number,
  ) {
    if (event.button !== 0 || pick) return;
    const rects = [
      ...(flip.containerRef.current?.querySelectorAll<HTMLElement>("[data-flip-id]") ?? []),
    ].map((row) => row.getBoundingClientRect());
    const rect = rects[index];
    const first = rects[0];
    const last = rects.at(-1);
    if (!rect || !first || !last) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({
      id: project.id,
      from: index,
      to: index,
      startY: event.clientY,
      dy: 0,
      height: rect.height,
      min: first.top - rect.top,
      max: last.bottom - rect.bottom,
      midpoints: rects.map((r) => r.top + r.height / 2),
      centre: rect.top + rect.height / 2,
    });
    setAnnouncement(`${project.name} picked up.`);
  }

  function followPointer(event: PointerEvent<HTMLButtonElement>) {
    if (!drag) return;
    const dy = Math.min(Math.max(event.clientY - drag.startY, drag.min), drag.max);
    setDrag({ ...drag, dy, to: dropIndex(drag.midpoints, drag.from, drag.centre + dy) });
  }

  function drop() {
    if (!drag) return;
    const name = byId.get(drag.id)?.name ?? "Project";
    flip.snapshot();
    setDrag(undefined);
    setDrops((count) => count + 1);
    if (drag.to !== drag.from) move(drag.id, drag.to);
    setAnnouncement(`${name} moved to position ${drag.to + 1} of ${ids.length}.`);
  }

  function reorderByKey(
    event: KeyboardEvent<HTMLButtonElement>,
    project: ProjectSummary,
    index: number,
  ) {
    const step = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
    const name = project.name;
    if (pick) {
      event.preventDefault();
      event.stopPropagation();
      if (step !== 0) {
        const at = Math.min(Math.max(pick.at + step, 0), ids.length - 1);
        focusAfterMove.current = pick.id;
        setPick({ ...pick, at });
        setAnnouncement(`${name} moved to position ${at + 1} of ${ids.length}.`);
      } else if (event.key === " " || event.key === "Enter") {
        setPick(undefined);
        if (pick.at !== pick.from) move(pick.id, pick.at);
        setAnnouncement(`${name} dropped at position ${pick.at + 1} of ${ids.length}.`);
      } else if (event.key === "Escape") {
        focusAfterMove.current = pick.id;
        setPick(undefined);
        setAnnouncement("Reorder cancelled.");
      }
      return;
    }
    if (event.key === " ") {
      event.preventDefault();
      setPick({ id: project.id, from: index, at: index });
      setAnnouncement(
        `${name} picked up. Use the arrow keys to move it, Space to drop it, Escape to cancel.`,
      );
    } else if (event.altKey && step !== 0) {
      event.preventDefault();
      moveTo(project, index + step);
    }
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
            <tbody ref={flip.containerRef} className="block">
              {rows.map((project, index) => (
                <ProjectRow
                  key={project.id}
                  project={project}
                  index={index}
                  last={index === rows.length - 1}
                  lifted={drag?.id === project.id || pick?.id === project.id}
                  offset={
                    !drag
                      ? 0
                      : drag.id === project.id
                        ? drag.dy
                        : shiftFor(index, drag.from, drag.to) * drag.height
                  }
                  dragging={drag !== undefined}
                  onMove={(to) => moveTo(project, to)}
                  onHandlePointerDown={(event) => startDrag(event, project, index)}
                  onHandlePointerMove={followPointer}
                  onHandlePointerUp={drop}
                  onHandleKeyDown={(event) => reorderByKey(event, project, index)}
                />
              ))}
            </tbody>
          </table>
          <div className="mx-3 mt-4 flex flex-wrap justify-between gap-x-4 gap-y-2 text-tertiary text-xs">
            <span>Drag to reorder. The sidebar uses the same order.</span>
            <span role="status" className="sr-only">
              {announcement}
            </span>
            <span>{trashNote(settings.data?.trashRetentionDays)}</span>
          </div>
        </div>
      )}
    </section>
  );
}
