import { IconButton, Kbd, Menu, SidebarItem, SidebarSection } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { errorMessage } from "../lib/error-message.js";
import { formatKeys } from "../lib/format-keys.js";
import { hako } from "../lib/hako-client.js";
import type { SignedInSession } from "../models/signed-in-session.js";
import { healthQuery, projectsQuery, tagsQuery } from "../queries/library-queries.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";

type Props = {
  session: SignedInSession;
  onSearch(): void;
  onAddItem(): void;
  onNewProject(): void;
};

type RowProps = { label: string; onRename(): void; onDelete(): void; children: ReactNode };

const onError = (err: unknown) => window.alert(errorMessage(err));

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

  const renameProjectMutation = useLibraryMutation(({ id, name }: { id: string; name: string }) =>
    hako.projects.update(id, { name }),
  );
  const deleteProjectMutation = useLibraryMutation(hako.projects.delete);
  const renameTagMutation = useLibraryMutation(({ id, name }: { id: string; name: string }) =>
    hako.tags.update(id, { name }),
  );
  const deleteTagMutation = useLibraryMutation(hako.tags.delete);

  // TODO(ui): replace window.prompt/confirm with Dialog when plan 03's screens are rebuilt.
  function handleRename(kind: "project" | "tag", id: string, current: string) {
    const name = window.prompt(`Rename ${kind}`, current)?.trim();
    if (!name || name === current) return;
    if (kind === "project") {
      renameProjectMutation.mutate({ id, name }, { onError });
      return;
    }
    renameTagMutation.mutate(
      { id, name },
      {
        onError,
        onSuccess: (tag) => {
          if (params.tagName !== current) return;
          void navigate({ to: "/tags/$tagName", params: { tagName: tag.name } });
        },
      },
    );
  }

  function handleDelete(kind: "project" | "tag", id: string, name: string) {
    const consequence =
      kind === "project" ? "Its items stay, without a project." : "It is removed from its items.";
    if (!window.confirm(`Delete ${kind} "${name}"? ${consequence}`)) return;
    const viewing = kind === "project" ? params.projectId === id : params.tagName === name;
    const onSuccess = () => {
      if (viewing) void navigate({ to: "/" });
    };
    const mutation = kind === "project" ? deleteProjectMutation : deleteTagMutation;
    mutation.mutate(id, { onError, onSuccess });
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
      </nav>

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
            onRename={() => handleRename("project", project.id, project.name)}
            onDelete={() => handleDelete("project", project.id, project.name)}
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
            onRename={() => handleRename("tag", tag.id, tag.name)}
            onDelete={() => handleDelete("tag", tag.id, tag.name)}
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
    </aside>
  );
}
