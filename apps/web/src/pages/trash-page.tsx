import type { RestoreRequest, TrashEntry } from "@hako/schemas";
import {
  Button,
  EmptyState,
  Icon,
  OriginMarker,
  ProjectIcon,
  Skeleton,
  TrashEntryRow,
  TypeIcon,
  useToast,
} from "@hako/ui";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { ConfirmDialog } from "../components/shared/confirm-dialog.js";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { colorToken } from "../lib/smart-view-color.js";
import { deletedLabel, entryLabel, purgeLabel } from "../lib/trash-labels.js";
import { settingsQuery, trashEntryItemsQuery, trashQuery } from "../queries/library-queries.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";

type EntryProps = {
  entry: TrashEntry;
  selected: boolean;
  onSelectedChange(selected: boolean): void;
  onRestore(selection: RestoreRequest): void;
  restoring: boolean;
};

const itemLinkClass = "text-primary no-underline hover:underline";

function EntryItems({
  deletionId,
  onRestore,
}: {
  deletionId: string;
  onRestore(id: string): void;
}) {
  const items = useQuery(trashEntryItemsQuery(deletionId));
  if (items.isPending) return <Skeleton variant="row" count={2} />;
  if (items.isError) return <p className="text-danger text-xs">{errorMessage(items.error)}</p>;
  return (
    <ul className="flex flex-col">
      {items.data.items.map((item) => (
        <li key={item.id} className="flex min-h-row-height items-center gap-3 pr-3">
          <TypeIcon type={item.type} />
          <Link
            to="/trash/items/$itemId"
            params={{ itemId: item.id }}
            className={`min-w-0 flex-1 truncate text-sm ${itemLinkClass}`}
          >
            {item.title}
          </Link>
          <Button variant="ghost" size="sm" onClick={() => onRestore(item.id)}>
            Restore
          </Button>
        </li>
      ))}
    </ul>
  );
}

function Entry({ entry, selected, onSelectedChange, onRestore, restoring }: EntryProps) {
  const [expanded, setExpanded] = useState(false);
  const [first] = entry.preview;
  const { project } = entry;
  const single = !project && entry.itemCount === 1 && first;
  const name = entryLabel(entry);
  return (
    <TrashEntryRow
      icon={single ? (first.type === "article" ? "article" : "link") : "layers"}
      {...(project && {
        leading: <ProjectIcon icon={project.icon} color={colorToken(project.color)} />,
      })}
      name={name}
      label={
        single ? (
          <Link to="/trash/items/$itemId" params={{ itemId: first.id }} className={itemLinkClass}>
            {name}
          </Link>
        ) : (
          name
        )
      }
      {...(entry.actor.startsWith("apiKey:") && {
        origin: <OriginMarker origin="agent" label="Deleted by an agent" compact />,
      })}
      deletedLabel={deletedLabel(entry.createdAt)}
      {...(entry.purgeAt && { purgeLabel: purgeLabel(entry.purgeAt) })}
      selected={selected}
      onSelectedChange={onSelectedChange}
      onRestore={() => onRestore({ deletionIds: [entry.id] })}
      restoring={restoring}
      {...(!single && entry.itemCount > 0 && { expanded, onExpandedChange: setExpanded })}
    >
      <EntryItems deletionId={entry.id} onRestore={(id) => onRestore({ itemIds: [id] })} />
    </TrashEntryRow>
  );
}

export function TrashPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const search = useSearch({ from: "/trash" });
  const trash = useInfiniteQuery(trashQuery);
  const settings = useQuery(settingsQuery);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmingPurge, setConfirmingPurge] = useState(false);
  const restore = useLibraryMutation(hako.trash.restore, {});
  const purge = useLibraryMutation((deletionIds: string[]) => hako.trash.purge({ deletionIds }));
  const empty = useLibraryMutation(() => hako.trash.empty());

  const entries = trash.data?.pages.flatMap((page) => page.deletions) ?? [];
  const itemCount = trash.data?.pages[0]?.itemCount ?? 0;
  const retention = settings.data?.trashRetentionDays;
  const selectedIds = entries.filter((e) => selected.has(e.id)).map((e) => e.id);
  const selectedItems = entries
    .filter((e) => selected.has(e.id))
    .reduce((sum, e) => sum + e.itemCount, 0);
  const confirmingEmpty = search.confirm === "empty";

  function setConfirmingEmpty(open: boolean) {
    void navigate({ to: "/trash", search: open ? { confirm: "empty" } : {}, replace: true });
  }

  function toggle(id: string, on: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function restoreSelection(selection: RestoreRequest) {
    restore.mutate(selection, {
      onSuccess: () => setSelected(new Set()),
      onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
    });
  }

  function purged(count: number) {
    setSelected(new Set());
    toast.show({
      message: `Deleted ${count} item${count === 1 ? "" : "s"} forever`,
      tone: "success",
    });
  }

  return (
    <section className="flex flex-col gap-6">
      <header className="flex items-center gap-3">
        <h1 className="min-w-0 flex-1 truncate text-primary text-xl">Trash</h1>
        <Button
          variant="danger"
          disabled={itemCount === 0}
          onClick={() => setConfirmingEmpty(true)}
        >
          Empty trash
        </Button>
      </header>

      {typeof retention === "number" && (
        <p className="flex items-center gap-2 rounded-md border px-4 py-3 text-secondary text-sm">
          <Icon name="clock" size="nav" className="text-tertiary" />
          Items in the trash are deleted forever after {retention} days.
        </p>
      )}

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md bg-hover px-3 py-2">
          <span className="flex-1 text-secondary text-sm">
            {selectedItems} item{selectedItems === 1 ? "" : "s"} selected
          </span>
          <Button
            size="sm"
            loading={restore.isPending}
            onClick={() => restoreSelection({ deletionIds: selectedIds })}
          >
            Restore
          </Button>
          <Button size="sm" variant="danger" onClick={() => setConfirmingPurge(true)}>
            Delete forever
          </Button>
        </div>
      )}

      {trash.isPending ? (
        <Skeleton variant="row" count={6} />
      ) : trash.isError ? (
        <EmptyState
          icon="alert"
          title="Couldn't load the trash"
          description={errorMessage(trash.error)}
        />
      ) : entries.length === 0 ? (
        <EmptyState
          icon="trash"
          title="The trash is empty"
          description="Deleted items wait here before they're gone for good."
        />
      ) : (
        <ul className="flex flex-col gap-px">
          {entries.map((entry) => (
            <Entry
              key={entry.id}
              entry={entry}
              selected={selected.has(entry.id)}
              onSelectedChange={(on) => toggle(entry.id, on)}
              onRestore={restoreSelection}
              restoring={restore.isPending && restore.variables?.deletionIds?.[0] === entry.id}
            />
          ))}
        </ul>
      )}

      {trash.hasNextPage && (
        <div className="flex justify-center">
          <Button loading={trash.isFetchingNextPage} onClick={() => void trash.fetchNextPage()}>
            Load more
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={confirmingPurge}
        onOpenChange={setConfirmingPurge}
        title={`Delete ${selectedItems} item${selectedItems === 1 ? "" : "s"} forever?`}
        description="Their saved content goes too. This can't be undone."
        confirmLabel="Delete forever"
        onConfirm={async () => purged((await purge.mutateAsync(selectedIds)).purged)}
      />
      <ConfirmDialog
        open={confirmingEmpty}
        onOpenChange={setConfirmingEmpty}
        title="Empty the trash?"
        description={`All ${itemCount} item${itemCount === 1 ? "" : "s"} in the trash will be deleted forever. This can't be undone.`}
        confirmLabel="Empty trash"
        onConfirm={async () => purged((await empty.mutateAsync(undefined)).purged)}
      />
    </section>
  );
}
