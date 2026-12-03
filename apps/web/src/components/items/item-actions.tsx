import type { ItemStatus, ItemSummary } from "@hako/schemas";
import { cx, Dialog, IconButton, Menu, Popover, useToast } from "@hako/ui";
import { useEffect, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { itemActionEntries } from "../../lib/item-action-entries.js";
import type { ItemActionId } from "../../models/item-action-entry.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { ProjectPickerDialog } from "../projects/project-picker-dialog.js";
import { ItemTagsEditor } from "./item-tags-editor.js";

type Props = {
  item: ItemSummary;
  variant?: "buttons" | "menu";
  onActiveChange?(active: boolean): void;
  className?: string;
};

export function ItemActions({ item, variant = "buttons", onActiveChange, className }: Props) {
  const toast = useToast();
  const [picking, setPicking] = useState(false);
  const [tagging, setTagging] = useState(false);
  const setStatus = useLibraryMutation(
    (status: ItemStatus, mutation) => hako.items.update(item.id, { status }, mutation),
    {},
  );
  const move = useLibraryMutation(
    (projectId: string, mutation) => hako.items.update(item.id, { projectId }, mutation),
    {},
  );
  const remove = useLibraryMutation(
    (_: undefined, mutation) => hako.items.delete(item.id, mutation),
    {
      openTrash: true,
    },
  );
  const busy = setStatus.isPending || move.isPending || remove.isPending;
  const active = picking || tagging;
  const entries = itemActionEntries(item.status);

  useEffect(() => {
    onActiveChange?.(active);
  }, [active, onActiveChange]);

  const showError = (err: Error) => toast.show({ message: errorMessage(err), tone: "danger" });

  function run(id: ItemActionId) {
    switch (id) {
      case "read":
      case "unarchive":
        return setStatus.mutate("read", { onError: showError });
      case "archive":
        return setStatus.mutate("archived", { onError: showError });
      case "move":
        return setPicking(true);
      case "tag":
        return setTagging(true);
      case "delete":
        return remove.mutate(undefined, { onError: showError });
    }
  }

  return (
    <>
      {variant === "menu" ? (
        <>
          <Menu
            align="end"
            trigger={
              <IconButton icon="more" label={`${item.title} actions`} className={className} />
            }
            items={entries.map((entry) => ({
              label: entry.label,
              icon: entry.icon,
              disabled: busy,
              ...(entry.id === "delete" && { danger: true }),
              onSelect: () => run(entry.id),
            }))}
          />
          <Dialog open={tagging} onOpenChange={setTagging} title="Tags" description={item.title}>
            <ItemTagsEditor item={item} />
          </Dialog>
        </>
      ) : (
        <div className={cx("flex items-center gap-0.5", className)}>
          {entries.map((entry) =>
            entry.id === "tag" ? (
              <Popover
                key={entry.id}
                align="end"
                open={tagging}
                onOpenChange={setTagging}
                className="w-72"
                trigger={<IconButton icon={entry.icon} label={entry.label} disabled={busy} />}
              >
                <ItemTagsEditor item={item} autoFocus />
              </Popover>
            ) : (
              <IconButton
                key={entry.id}
                icon={entry.icon}
                label={entry.label}
                {...(entry.kbd && { kbd: entry.kbd })}
                disabled={busy}
                onClick={() => run(entry.id)}
              />
            ),
          )}
        </div>
      )}
      <ProjectPickerDialog
        open={picking}
        title="Move to project"
        description={item.title}
        submitLabel="Move"
        busy={move.isPending}
        onClose={() => setPicking(false)}
        onPick={(projectId) => {
          move.mutate(projectId, { onError: showError });
          setPicking(false);
        }}
      />
    </>
  );
}
