import type { SmartView } from "@hako/schemas";
import { cx, IconButton, Menu, SidebarItem, SidebarSection, useToast } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { type DragEvent, useState } from "react";
import { useOverlays } from "../../lib/app-context.js";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { moveId } from "../../lib/move-id.js";
import { colorToken } from "../../lib/smart-view-color.js";
import { smartViewCountsQuery, smartViewsQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { ConfirmDialog } from "../shared/confirm-dialog.js";

const dragType = "application/x-hako-smart-view";

export function SmartViewsSection() {
  const views = useQuery(smartViewsQuery);
  const counts = useQuery({ ...smartViewCountsQuery, enabled: views.isSuccess });
  const overlays = useOverlays();
  const navigate = useNavigate();
  const params = useParams({ strict: false });
  const toast = useToast();
  const reorder = useLibraryMutation(hako.smartViews.reorder, {});
  const remove = useLibraryMutation(hako.smartViews.delete, {});
  const [deleting, setDeleting] = useState<SmartView>();
  const [dropTarget, setDropTarget] = useState<string>();
  const ids = views.data?.map((v) => v.id) ?? [];

  function move(id: string, to: number) {
    const next = moveId(ids, id, to);
    if (next.join() === ids.join()) return;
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

  async function confirmDelete(view: SmartView) {
    await remove.mutateAsync(view.id);
    if (params.viewId === view.id) await navigate({ to: "/" });
  }

  return (
    <SidebarSection
      label="Smart views"
      action={
        <IconButton
          icon="plus"
          label="New smart view"
          size="sm"
          onClick={() => overlays.openNewSmartView()}
        />
      }
    >
      {views.isError && <p className="px-2 text-danger text-xs">{views.error.message}</p>}
      {views.data?.length === 0 && <p className="px-2 text-tertiary text-xs">No smart views yet</p>}
      {views.data?.map((view, index) => {
        const token = colorToken(view.color);
        return (
          <div
            key={view.id}
            className={cx(
              "group/row relative rounded-md touch:pr-9",
              dropTarget === view.id && "bg-hover",
            )}
          >
            <SidebarItem
              asChild
              icon={view.icon}
              {...(token && { iconColor: token })}
              label={view.name}
              count={counts.data?.[view.id] ?? "–"}
            >
              <Link
                to="/views/$viewId"
                params={{ viewId: view.id }}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.setData(dragType, view.id);
                  event.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(event) => {
                  if (!event.dataTransfer.types.includes(dragType)) return;
                  event.preventDefault();
                  setDropTarget(view.id);
                }}
                onDragLeave={() => setDropTarget(undefined)}
                onDrop={(event) => handleDrop(event, view.id)}
              />
            </SidebarItem>
            <div className="absolute top-1/2 right-1 -translate-y-1/2 rounded-sm bg-hover opacity-0 focus-within:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100 touch:opacity-100 touch:bg-transparent">
              <Menu
                align="end"
                trigger={
                  <IconButton icon="more" label={`Smart view ${view.name} actions`} size="sm" />
                }
                items={[
                  {
                    label: "Edit…",
                    onSelect: () => overlays.openSmartViewDialog({ mode: "edit", view }),
                  },
                  {
                    label: "Duplicate…",
                    icon: "copy",
                    onSelect: () => overlays.openSmartViewDialog({ mode: "duplicate", view }),
                  },
                  {
                    label: "Move up",
                    disabled: index === 0,
                    onSelect: () => move(view.id, index - 1),
                  },
                  {
                    label: "Move down",
                    disabled: index === ids.length - 1,
                    onSelect: () => move(view.id, index + 1),
                  },
                  { type: "separator" },
                  {
                    label: "Delete…",
                    icon: "trash",
                    danger: true,
                    onSelect: () => setDeleting(view),
                  },
                ]}
              />
            </div>
          </div>
        );
      })}
      <ConfirmDialog
        open={deleting !== undefined}
        onOpenChange={(open) => {
          if (!open) setDeleting(undefined);
        }}
        title={`Delete smart view "${deleting?.name ?? ""}"?`}
        description="Only the view is deleted; its items stay where they are."
        confirmLabel="Delete smart view"
        onConfirm={async () => {
          if (deleting) await confirmDelete(deleting);
        }}
      />
    </SidebarSection>
  );
}
