import type { ItemStatus, ItemSummary } from "@hako/schemas";
import { cx, IconButton, Popover, useToast } from "@hako/ui";
import { useEffect, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { ProjectPickerDialog } from "../projects/project-picker-dialog.js";
import { ItemTagsEditor } from "./item-tags-editor.js";

type Props = {
  item: ItemSummary;
  onActiveChange?(active: boolean): void;
  className?: string;
};

export function ItemActions({ item, onActiveChange, className }: Props) {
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

  useEffect(() => {
    onActiveChange?.(active);
  }, [active, onActiveChange]);

  const showError = (err: Error) => toast.show({ message: errorMessage(err), tone: "danger" });

  function changeStatus(status: ItemStatus) {
    setStatus.mutate(status, { onError: showError });
  }

  return (
    <>
      <div className={cx("flex items-center gap-0.5", className)}>
        {item.status === "inbox" && (
          <IconButton
            icon="check"
            label="Mark read"
            disabled={busy}
            onClick={() => changeStatus("read")}
          />
        )}
        {item.status === "archived" ? (
          <IconButton
            icon="inbox"
            label="Unarchive"
            disabled={busy}
            onClick={() => changeStatus("read")}
          />
        ) : (
          <IconButton
            icon="archive"
            label="Archive"
            disabled={busy}
            onClick={() => changeStatus("archived")}
          />
        )}
        <IconButton
          icon="move"
          label="Move to project…"
          disabled={busy}
          onClick={() => setPicking(true)}
        />
        <Popover
          align="end"
          open={tagging}
          onOpenChange={setTagging}
          className="w-72"
          trigger={<IconButton icon="tag" label="Tag…" disabled={busy} />}
        >
          <ItemTagsEditor item={item} autoFocus />
        </Popover>
        <IconButton
          icon="trash"
          label="Delete"
          disabled={busy}
          onClick={() => remove.mutate(undefined, { onError: showError })}
        />
      </div>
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
