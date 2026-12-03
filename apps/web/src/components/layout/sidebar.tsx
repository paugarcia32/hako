import {
  cx,
  HoverHighlight,
  IconButton,
  Kbd,
  Menu,
  SidebarItem,
  SidebarSection,
  useHoverHighlight,
} from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useParams } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { formatCount } from "../../lib/format.js";
import { formatKeys } from "../../lib/format-keys.js";
import { hako } from "../../lib/hako-client.js";
import type { LibraryTarget } from "../../models/library-target.js";
import type { SignedInSession } from "../../models/signed-in-session.js";
import {
  healthQuery,
  itemStatusCountsQuery,
  tagsQuery,
  trashSummaryQuery,
} from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { FeedsSection } from "../feeds/feeds-section.js";
import { BackgroundActivity } from "../jobs/background-activity.js";
import { ProjectsSection } from "../projects/projects-section.js";
import { SmartViewsSection } from "../search/smart-views-section.js";
import { ConfirmDialog } from "../shared/confirm-dialog.js";
import { NameDialog } from "../shared/name-dialog.js";
import { NewTagDialog } from "../tags/new-tag-dialog.js";

type Props = {
  session: SignedInSession;
  placement: "column" | "drawer";
  hidden: boolean;
  onHide(): void;
  onSearch(): void;
  onAddItem(): void;
  onNewProject(): void;
};

type RowProps = { label: string; onRename(): void; onDelete(): void; children: ReactNode };

function countProps(total: number | undefined) {
  return total === undefined ? {} : { count: formatCount(total) };
}

function EditableRow({ label, onRename, onDelete, children }: RowProps) {
  return (
    <div className="group/row relative touch:pr-9">
      {children}
      <div className="absolute top-1/2 right-1 -translate-y-1/2 rounded-sm bg-hover opacity-0 focus-within:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100 touch:opacity-100 touch:bg-transparent">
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

export function Sidebar({
  session,
  placement,
  hidden,
  onHide,
  onSearch,
  onAddItem,
  onNewProject,
}: Props) {
  const tags = useQuery(tagsQuery);
  const health = useQuery(healthQuery);
  const navigate = useNavigate();
  const onSettings = useLocation({
    select: (location) => location.pathname.startsWith("/settings"),
  });
  const params = useParams({ strict: false });
  const pathname = useLocation({ select: (location) => location.pathname });
  const highlight = useHoverHighlight<HTMLDivElement>(
    "[data-sidebar-item]",
    "[data-sidebar-item][aria-current=page]",
    pathname,
  );

  const renameTagMutation = useLibraryMutation(
    ({ id, name }: { id: string; name: string }, mutation) =>
      hako.tags.update(id, { name }, mutation),
    {},
  );
  const deleteTagMutation = useLibraryMutation(hako.tags.delete, {});
  const trashCount = useQuery(trashSummaryQuery);
  const statusCounts = useQuery(itemStatusCountsQuery);

  const [renaming, setRenaming] = useState<LibraryTarget>();
  const [deleting, setDeleting] = useState<LibraryTarget>();
  const [creatingTag, setCreatingTag] = useState(false);

  async function rename(target: LibraryTarget, name: string) {
    const tag = await renameTagMutation.mutateAsync({ id: target.id, name });
    if (params.tagName === target.name) {
      await navigate({ to: "/tags/$tagName", params: { tagName: tag.name } });
    }
  }

  async function remove(target: LibraryTarget) {
    await deleteTagMutation.mutateAsync([target.id]);
    if (params.tagName === target.name) await navigate({ to: "/" });
  }

  return (
    <aside
      id={placement === "column" ? "sidebar" : undefined}
      inert={hidden}
      className={
        placement === "drawer"
          ? "flex min-h-full flex-col bg-app"
          : cx(
              "sticky top-0 h-screen shrink-0 overflow-hidden bg-app transition-[width] duration-base ease-out",
              hidden ? "w-0" : "w-sidebar-width",
            )
      }
    >
      <div
        ref={highlight.containerRef}
        data-highlight
        className={
          placement === "drawer"
            ? "relative flex flex-1 flex-col gap-4 p-3"
            : cx(
                "relative flex h-full w-sidebar-width flex-col gap-4 overflow-y-auto p-3 transition-[translate,opacity] ease-out *:shrink-0",
                hidden
                  ? "-translate-x-6 opacity-0 duration-fast"
                  : "delay-[calc(var(--duration-stagger)*3)] duration-base",
              )
        }
      >
        <HoverHighlight box={highlight.box} />
        <div className="flex items-center gap-1 pl-2">
          <Link to="/" className="flex-1 text-base-medium text-primary no-underline">
            Hako
          </Link>
          {placement === "drawer" ? (
            <IconButton icon="x" label="Close menu" onClick={onHide} />
          ) : (
            <IconButton
              icon="sidebar"
              label="Hide sidebar"
              aria-controls="sidebar"
              kbd={formatKeys("mod+b")}
              onClick={onHide}
            />
          )}
          <IconButton icon="plus" label="Add item" kbd="A" onClick={onAddItem} />
        </div>

        <SidebarItem
          icon="search"
          label="Search or jump to…"
          className="border border-strong text-tertiary"
          trailing={<Kbd>{formatKeys("mod+k")}</Kbd>}
          onClick={onSearch}
        />

        <nav aria-label="Views" className="flex flex-col gap-0.5">
          <SidebarItem asChild icon="inbox" label="Inbox" {...countProps(statusCounts.data?.inbox)}>
            <Link to="/" activeOptions={{ exact: true }} />
          </SidebarItem>
          <SidebarItem asChild icon="layers" label="All" {...countProps(statusCounts.data?.all)}>
            <Link to="/all" />
          </SidebarItem>
          <SidebarItem
            asChild
            icon="archive"
            label="Archive"
            {...countProps(statusCounts.data?.archived)}
          >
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

        <ProjectsSection onNewProject={onNewProject} />

        <FeedsSection />

        <SidebarSection
          label="Tags"
          collapsible
          action={
            <span className="inline-flex gap-0.5">
              <IconButton
                icon="settings"
                label="Manage tags"
                size="sm"
                onClick={() => void navigate({ to: "/tags", search: {} })}
              />
              <IconButton
                icon="plus"
                label="New tag"
                size="sm"
                onClick={() => setCreatingTag(true)}
              />
            </span>
          }
        >
          <SidebarItem asChild icon="tag" label="All tags" count={tags.data?.length ?? 0}>
            <Link to="/tags" activeOptions={{ exact: true }} />
          </SidebarItem>
          {tags.isError && <p className="px-2 text-danger text-xs">{tags.error.message}</p>}
          {tags.data?.length === 0 && <p className="px-2 text-tertiary text-xs">No tags yet</p>}
          {tags.data?.map((tag) => (
            <EditableRow
              key={tag.id}
              label={`Tag ${tag.name}`}
              onRename={() => setRenaming({ kind: "tag", id: tag.id, name: tag.name })}
              onDelete={() => setDeleting({ kind: "tag", id: tag.id, name: tag.name })}
            >
              <SidebarItem
                asChild
                icon={tag.status === "suggested" ? "sparkle" : "tag"}
                label={
                  tag.status === "suggested" ? (
                    <span className="text-tertiary">{tag.name}</span>
                  ) : (
                    tag.name
                  )
                }
                count={tag.itemCount}
              >
                <Link to="/tags/$tagName" params={{ tagName: tag.name }} />
              </SidebarItem>
            </EditableRow>
          ))}
        </SidebarSection>

        <div className="mt-auto flex flex-col gap-0.5 border-t pt-2">
          <BackgroundActivity />
          <SidebarItem asChild icon="settings" label="Settings" active={onSettings}>
            <Link to="/settings/profile" />
          </SidebarItem>
          <Menu
            align="start"
            trigger={<SidebarItem icon="user" label={session.email} />}
            items={[
              {
                label: "Account settings",
                onSelect: () => void navigate({ to: "/settings/profile" }),
              },
              { label: "Log out", onSelect: () => void session.signOut() },
            ]}
          />
          {health.data && (
            <p className="px-2 pt-2 text-tertiary text-xs">Hako v{health.data.version}</p>
          )}
        </div>

        <NewTagDialog
          open={creatingTag}
          onOpenChange={setCreatingTag}
          onUseExisting={(tag) =>
            void navigate({ to: "/tags/$tagName", params: { tagName: tag.name }, search: {} })
          }
        />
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
          description="The tag is removed from its items. You can undo this for a while."
          confirmLabel={`Delete ${deleting?.kind ?? ""}`}
          onConfirm={async () => {
            if (deleting) await remove(deleting);
          }}
        />
      </div>
    </aside>
  );
}
