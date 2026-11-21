import { type ItemDetail, itemStatuses, type UpdateItemInput } from "@hako/schemas";
import {
  Icon,
  Menu,
  type MenuEntry,
  ProjectIcon,
  SegmentedControl,
  type SegmentOption,
} from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { projectToken } from "../../lib/project-appearance.js";
import { projectsQuery } from "../../queries/library-queries.js";
import { ItemTagsEditor } from "./item-tags-editor.js";

type Props = { item: ItemDetail; onChange(patch: UpdateItemInput): void };
type RowProps = { label: string; top?: boolean; children: ReactNode };

const statusOptions: SegmentOption[] = [
  { value: "inbox", label: "Inbox", icon: "inbox" },
  { value: "read", label: "Read", icon: "check" },
  { value: "archived", label: "Archived", icon: "archive" },
];

function Row({ label, top, children }: RowProps) {
  return (
    <>
      <dt className={top ? "pt-1.5 text-sm text-tertiary" : "text-sm text-tertiary"}>{label}</dt>
      <dd className={top ? "pt-1" : undefined}>{children}</dd>
    </>
  );
}

export function ItemProperties({ item, onChange }: Props) {
  const projects = useQuery(projectsQuery);
  const project = item.project;
  const projectEntries: MenuEntry[] = [
    {
      label: "No project",
      checked: !project,
      onSelect: () => onChange({ projectId: null }),
    },
    ...(projects.data?.map((p): MenuEntry => {
      const token = projectToken(p);
      return {
        label: p.name,
        ...(token && { dot: token }),
        checked: p.id === project?.id,
        onSelect: () => onChange({ projectId: p.id }),
      };
    }) ?? []),
  ];

  return (
    <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2">
      <Row label="Project">
        <Menu
          align="start"
          items={projectEntries}
          trigger={
            <button
              type="button"
              aria-label={`Project: ${project?.name ?? "none"}. Change project`}
              className="inline-flex h-control-md cursor-pointer items-center gap-2 rounded-sm border border-control bg-surface pr-2 pl-3 text-primary text-sm transition-colors duration-fast ease-out hover:bg-hover focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring"
            >
              {project && <ProjectIcon icon={project.icon} color={projectToken(project)} />}
              <span className={project ? undefined : "text-tertiary"}>
                {project?.name ?? "No project"}
              </span>
              <Icon name="chevronDown" size="nav" className="text-tertiary" />
            </button>
          }
        />
      </Row>
      <Row label="Status">
        <SegmentedControl
          label="Status"
          options={statusOptions}
          value={item.status}
          onValueChange={(value) => {
            const status = itemStatuses.find((s) => s === value);
            if (status) onChange({ status });
          }}
        />
      </Row>
      <Row label="Tags" top>
        <ItemTagsEditor item={item} collapsed />
      </Row>
    </dl>
  );
}
