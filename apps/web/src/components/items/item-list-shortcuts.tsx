import type { ItemSummary } from "@hako/schemas";
import { useToast } from "@hako/ui";
import type { RefObject } from "react";
import { useShortcut } from "../../lib/app-context.js";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { stepCursor } from "../../lib/step-cursor.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";

type Props = {
  root: RefObject<HTMLElement | null>;
  items: ItemSummary[];
  openId: string | undefined;
  archiveRemovesRow: boolean;
  selected: ReadonlySet<string>;
  onSelect(id: string, on: boolean): void;
  onClearSelection(): void;
};

function visibleRows(root: HTMLElement | null): HTMLElement[] {
  return [...(root?.querySelectorAll<HTMLElement>("[data-item-id]") ?? [])].filter(
    (row) => !row.inert,
  );
}

function focusedRow(root: HTMLElement | null): HTMLElement | undefined {
  const row = document.activeElement?.closest<HTMLElement>("[data-item-id]");
  return row && root?.contains(row) ? row : undefined;
}

function focusRow(row: HTMLElement | undefined) {
  row?.querySelector<HTMLElement>("[data-item-link]")?.focus();
}

function CursorKeys({ root, onClearSelection }: Pick<Props, "root" | "onClearSelection">) {
  function move(delta: number) {
    const rows = visibleRows(root.current);
    const current = focusedRow(root.current);
    focusRow(rows[stepCursor(current ? rows.indexOf(current) : -1, delta, rows.length)]);
  }
  useShortcut("j", "Next item", () => move(1));
  useShortcut("k", "Previous item", () => move(-1));
  useShortcut("Escape", "Clear selection", onClearSelection);
  return null;
}

export function ItemListShortcuts({
  root,
  items,
  openId,
  archiveRemovesRow,
  selected,
  onSelect,
  onClearSelection,
}: Props) {
  const toast = useToast();
  const showError = (err: Error) => toast.show({ message: errorMessage(err), tone: "danger" });
  const toggleArchive = useLibraryMutation(
    (item: ItemSummary, mutation) =>
      hako.items.update(
        item.id,
        { status: item.status === "archived" ? "read" : "archived" },
        mutation,
      ),
    {},
  );
  const markRead = useLibraryMutation(
    (id: string, mutation) => hako.items.update(id, { status: "read" }, mutation),
    {},
  );

  const current = () => {
    const id = openId ?? focusedRow(root.current)?.dataset.itemId;
    return items.find((item) => item.id === id);
  };

  useShortcut("x", "Select item", () => {
    const item = current();
    if (item) onSelect(item.id, !selected.has(item.id));
  });
  useShortcut("e", "Archive or unarchive item", () => {
    const item = current();
    if (!item) return;
    const row = focusedRow(root.current);
    if (row && !openId && archiveRemovesRow) {
      // The row folds away, so the cursor goes to the row that takes its place.
      const rows = visibleRows(root.current);
      const index = rows.indexOf(row);
      focusRow(rows[index + 1] ?? rows[index - 1]);
    }
    toggleArchive.mutate(item, { onError: showError });
  });
  useShortcut("r", "Mark item read", () => {
    const item = current();
    if (item?.status === "inbox") markRead.mutate(item.id, { onError: showError });
  });

  return openId ? null : <CursorKeys root={root} onClearSelection={onClearSelection} />;
}

export function SelectionShortcuts({ onMove, onTag }: { onMove(): void; onTag(): void }) {
  useShortcut("m", "Move selected items to a project", onMove);
  useShortcut("t", "Tag selected items", onTag);
  return null;
}
