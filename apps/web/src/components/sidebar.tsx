import { IconButton, Kbd, Menu, SidebarItem, SidebarSection } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { formatKeys } from "../lib/format-keys.js";
import { hako } from "../lib/hako-client.js";
import type { LibraryTarget } from "../models/library-target.js";
import type { SignedInSession } from "../models/signed-in-session.js";
import {
  healthQuery,
  projectsQuery,
  tagsQuery,
  trashSummaryQuery,
} from "../queries/library-queries.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";
import { ConfirmDialog } from "./confirm-dialog.js";
import { NameDialog } from "./name-dialog.js";
import { SmartViewsSection } from "./smart-views-section.js";

type Props = {
  session: SignedInSession;
  onSearch(): void;
  onAddItem(): void;
  onNewProject(): void;
};

type RowProps = { label: string; onRename(): void; onDelete(): void; children: ReactNode };

function EditableRow({ label, onRename, onDelete, children }: RowProps) {
  return (
    <div className="group/row relative">
      {children}
      <div className="absolute top-1/2 right-1 -translate-y-1/2 rounded-sm bg-hover opacity-0 focus-within:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100">
        <Menu
          align="end"
          trigger={<IconButton icon="more" label={`${label} actions`} size="sm" />}
          items={[
            { label: "Rename…", onSelect: onRename },
            { type: "separator" },
            { label: "Delete…", icon: "trash", danger: true, onSelect: onDelete },
          ]}
        />
      </div>
    </div>
  );
}

export function Sidebar({ session, onSearch, onAddItem, onNewProject }: Props) {
  const projects = useQuery(projectsQuery);
  const tags = useQuery(tagsQuery);
  const health = useQuery(healthQuery);
  const navigate = useNavigate();
  const params = useParams({ strict: false });

  const renameProjectMutation = useLibraryMutation(
    ({ id, name }: { id: string; name: string }, mutation) =>
      hako.projects.update(id, { name }, mutation),
    {},
  );
  const deleteProjectMutation = useLibraryMutation(hako.projects.delete, {});
  const renameTagMutation = useLibraryMutation(
    ({ id, name }: { id: string; name: string }, mutation) =>
      hako.tags.update(id, { name }, mutation),
    {},
  );
  const deleteTagMutation = useLibraryMutation(hako.tags.delete, {});
  const trashCount = useQuery(trashSummaryQuery);

  const [renaming, setRenaming] = useState<LibraryTarget>();
  const [deleting, setDeleting] = useState<LibraryTarget>();

  async function rename(target: LibraryTarget, name: string) {
    if (target.kind === "project") {
      await renameProjectMutation.mutateAsync({ id: target.id, name });
      return;
    }
    const tag = await renameTagMutation.mutateAsync({ id: target.id, name });
    if (params.tagName === target.name) {
      await navigate({ to: "/tags/$tagName", params: { tagName: tag.name } });
    }
  }

  async function remove(target: LibraryTarget) {
    const viewing =
      target.kind === "project" ? params.projectId === target.id : params.tagName === target.name;
    if (target.kind === "project") await deleteProjectMutation.mutateAsync(target.id);
    else await deleteTagMutation.mutateAsync(target.id);
    if (viewing) await navigate({ to: "/" });
  }

  return (
    <aside className="flex shrink-0 flex-col gap-4 bg-app p-3 md:sticky md:top-0 md:h-screen md:w-sidebar-width md:overflow-y-auto">
      <div className="flex items-center gap-1 pl-2">
        <Link to="/" className="flex-1 text-base-medium text-primary no-underline">
          Hako
        </Link>
        <IconButton icon="plus" label="Add item" kbd="A" onClick={onAddItem} />
      </div>

      <SidebarItem
        icon="search"
        label="Search"
        trailing={<Kbd>{formatKeys("mod+k")}</Kbd>}
        onClick={onSearch}
      />

      <nav aria-label="Views" className="flex flex-col gap-px">
        <SidebarItem asChild icon="inbox" label="Inbox">
          <Link to="/" activeOptions={{ exact: true }} />
        </SidebarItem>
        <SidebarItem asChild icon="layers" label="All">
          <Link to="/all" />
        </SidebarItem>
        <SidebarItem asChild icon="archive" label="Archive">
          <Link to="/archived" />
        </SidebarItem>
        <SidebarItem
          asChild
          icon="trash"
          label="Trash"
          {...(trashCount.data ? { count: trashCount.data } : {})}
        >
          <Link to="/trash" />
        </SidebarItem>
      </nav>

      <SmartViewsSection />

      <SidebarSection
        label="Projects"
        action={<IconButton icon="plus" label="New project" size="sm" onClick={onNewProject} />}
      >
        {projects.isError && <p className="px-2 text-danger text-xs">{projects.error.message}</p>}
        {projects.data?.length === 0 && (
          <p className="px-2 text-tertiary text-xs">No projects yet</p>
        )}
        {projects.data?.map((project) => (
          <EditableRow
            key={project.id}
            label={`Project ${project.name}`}
            onRename={() => setRenaming({ kind: "project", id: project.id, name: project.name })}
            onDelete={() => setDeleting({ kind: "project", id: project.id, name: project.name })}
          >
            <SidebarItem asChild icon="folder" label={project.name} count={project.itemCount}>
              <Link to="/projects/$projectId" params={{ projectId: project.id }} />
            </SidebarItem>
          </EditableRow>
        ))}
      </SidebarSection>

      <SidebarSection label="Tags" collapsible>
        {tags.isError && <p className="px-2 text-danger text-xs">{tags.error.message}</p>}
        {tags.data?.length === 0 && <p className="px-2 text-tertiary text-xs">No tags yet</p>}
        {tags.data?.map((tag) => (
          <EditableRow
            key={tag.id}
            label={`Tag ${tag.name}`}
            onRename={() => setRenaming({ kind: "tag", id: tag.id, name: tag.name })}
            onDelete={() => setDeleting({ kind: "tag", id: tag.id, name: tag.name })}
          >
            <SidebarItem asChild icon="tag" label={tag.name} count={tag.itemCount}>
              <Link to="/tags/$tagName" params={{ tagName: tag.name }} />
            </SidebarItem>
          </EditableRow>
        ))}
      </SidebarSection>

      <div className="mt-auto flex flex-col gap-px">
        <SidebarItem asChild icon="settings" label="Settings">
          <Link to="/settings" />
        </SidebarItem>
        <Menu
          align="start"
          trigger={<SidebarItem icon="user" label={session.email} />}
          items={[{ label: "Log out", onSelect: () => void session.signOut() }]}
        />
        {health.data && (
          <p className="px-2 pt-2 text-tertiary text-xs">Hako v{health.data.version}</p>
        )}
      </div>

      <NameDialog
        open={renaming !== undefined}
        onOpenChange={(open) => {
          if (!open) setRenaming(undefined);
        }}
        title={`Rename ${renaming?.kind ?? ""}`}
        label="Name"
        initialName={renaming?.name ?? ""}
        submitLabel="Rename"
        onSubmit={async (name) => {
          if (renaming) await rename(renaming, name);
        }}
      />
      <ConfirmDialog
        open={deleting !== undefined}
        onOpenChange={(open) => {
          if (!open) setDeleting(undefined);
        }}
        title={`Delete ${deleting?.kind ?? ""} "${deleting?.name ?? ""}"?`}
        description={
          deleting?.kind === "project"
            ? "Its items stay, without a project. You can undo this for a while."
            : "The tag is removed from its items. You can undo this for a while."
        }
        confirmLabel={`Delete ${deleting?.kind ?? ""}`}
        onConfirm={async () => {
          if (deleting) await remove(deleting);
        }}
      />
    </aside>
  );
}
