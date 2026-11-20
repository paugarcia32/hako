import {
  type TagListFilter,
  type TagListSort,
  type TagSummary,
  tagListFilters,
  tagListSorts,
} from "@hako/schemas";
import {
  Button,
  EmptyState,
  Icon,
  IconButton,
  Menu,
  SegmentedControl,
  type SegmentOption,
  Skeleton,
  TagTableHeader,
  TagTableRow,
  useToast,
} from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "../components/shared/confirm-dialog.js";
import { MergeTagsDialog } from "../components/tags/merge-tags-dialog.js";
import { NewTagDialog } from "../components/tags/new-tag-dialog.js";
import { TagDescriptionCell } from "../components/tags/tag-description-cell.js";
import { TagDuplicatesPanel } from "../components/tags/tag-duplicates-panel.js";
import { TagNameCell } from "../components/tags/tag-name-cell.js";
import { useShortcut } from "../lib/app-context.js";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { lastUsedLabel, plural } from "../lib/tag-labels.js";
import { loadTagListPreference, saveTagListPreference } from "../lib/tag-list-preference.js";
import type { MergeDialogState } from "../models/merge-dialog-state.js";
import type { TagsPageSearch } from "../models/tags-page-search.js";
import { tagDuplicatesQuery, tagListQuery } from "../queries/library-queries.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";

const filterOptions: SegmentOption[] = [
  { value: "all", label: "All" },
  { value: "unused", label: "Unused" },
  { value: "agents", label: "Added by agents" },
];

const sortLabels: Record<TagListSort, string> = {
  most_used: "Most used",
  name: "Name",
  recently_used: "Recently used",
  newest: "Newest",
};

type ShortcutProps = {
  tags: TagSummary[];
  active: number;
  onActive(index: number): void;
  onToggle(tag: TagSummary): void;
  onOpen(tag: TagSummary): void;
  onRename(tag: TagSummary): void;
  onMerge(tag: TagSummary): void;
  onDelete(tag: TagSummary): void;
  onAccept(tag: TagSummary): void;
};

function TableShortcuts({
  tags,
  active,
  onActive,
  onToggle,
  onOpen,
  onRename,
  onMerge,
  onDelete,
  onAccept,
}: ShortcutProps) {
  const current = tags[active];
  const withCurrent = (run: (tag: TagSummary) => void) => () => {
    if (current) run(current);
  };
  useShortcut("j", "Next tag", () => onActive(Math.min(active + 1, tags.length - 1)));
  useShortcut("k", "Previous tag", () => onActive(Math.max(active - 1, 0)));
  useShortcut("x", "Select tag", withCurrent(onToggle));
  useShortcut("Enter", "Open tag", () => {
    // Enter on a focused control keeps doing what the control does.
    const focused = document.activeElement;
    if (focused instanceof HTMLButtonElement || focused instanceof HTMLAnchorElement) {
      focused.click();
      return;
    }
    if (current) onOpen(current);
  });
  useShortcut("r", "Rename tag", withCurrent(onRename));
  useShortcut("m", "Merge tag", withCurrent(onMerge));
  useShortcut("Delete", "Delete tag", withCurrent(onDelete));
  useShortcut("Backspace", "Delete tag", withCurrent(onDelete));
  useShortcut("shift+a", "Accept suggested tag", withCurrent(onAccept));
  return null;
}

function ClearSelectionShortcut({ onClear }: { onClear(): void }) {
  useShortcut("Escape", "Clear selection", onClear);
  return null;
}

export function TagsPage() {
  const toast = useToast();
  const navigate = useNavigate({ from: "/tags" });
  const search = useSearch({ from: "/tags" });
  const preference = loadTagListPreference();
  const filter: TagListFilter = search.filter ?? preference.filter;
  const sort: TagListSort = search.sort ?? preference.sort;
  const tags = useQuery(tagListQuery(filter, sort));
  const duplicates = useQuery(tagDuplicatesQuery);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [active, setActive] = useState(0);
  const [renaming, setRenaming] = useState<string>();
  const [merging, setMerging] = useState<MergeDialogState>();
  const [deleting, setDeleting] = useState<TagSummary[]>();

  const update = useLibraryMutation(
    ({ id, ...patch }: { id: string; name?: string; description?: string }, mutation) =>
      hako.tags.update(id, patch, mutation),
    {},
  );
  const remove = useLibraryMutation(hako.tags.delete, {});
  const accept = useLibraryMutation(hako.tags.accept, {});
  const reject = useLibraryMutation(hako.tags.reject, {});

  const list = tags.data ?? [];
  const selection = list.filter((t) => selected.has(t.id));
  const suggestedSelection = selection.filter((t) => t.status === "suggested");
  const duplicateCount = duplicates.data?.length ?? 0;

  useEffect(() => {
    saveTagListPreference({ filter, sort });
  }, [filter, sort]);

  function setSearch(next: Partial<TagsPageSearch>) {
    void navigate({ to: "/tags", search: { ...search, ...next }, replace: true });
  }

  function failed(err: unknown) {
    toast.show({ message: errorMessage(err), tone: "danger" });
  }

  function toggle(tag: TagSummary, on = !selected.has(tag.id)) {
    const next = new Set(selected);
    if (on) next.add(tag.id);
    else next.delete(tag.id);
    setSelected(next);
  }

  function clearSelection() {
    setSelected(new Set());
  }

  function openTag(tag: TagSummary) {
    void navigate({ to: "/tags/$tagName", params: { tagName: tag.name }, search: {} });
  }

  function mergeInto(existing: { id: string; name: string }, source: TagSummary) {
    const target = list.find((t) => t.id === existing.id);
    setMerging({ sources: [source], ...(target && { target }) });
  }

  function acceptTags(ids: string[]) {
    accept.mutate(ids, { onSuccess: clearSelection, onError: failed });
  }

  function rejectTags(ids: string[]) {
    reject.mutate(ids, { onSuccess: clearSelection, onError: failed });
  }

  const deletingItems = (deleting ?? []).reduce((sum, t) => sum + t.itemCount, 0);
  const [firstDeleting] = deleting ?? [];

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <h1 className="min-w-0 flex-1 truncate text-primary text-xl">Tags</h1>
          <Button variant="primary" icon="plus" onClick={() => setSearch({ create: true })}>
            New tag
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            label="Filter tags"
            options={filterOptions}
            value={filter}
            onValueChange={(value) => {
              const next = tagListFilters.find((f) => f === value);
              if (next) setSearch({ filter: next });
              clearSelection();
            }}
          />
          <Menu
            align="start"
            trigger={
              <Button variant="ghost" size="sm" icon="sort" iconRight="chevronDown">
                {sortLabels[sort]}
              </Button>
            }
            items={tagListSorts.map((option) => ({
              label: sortLabels[option],
              checked: option === sort,
              onSelect: () => setSearch({ sort: option }),
            }))}
          />
          <span className="flex-1" />
          {filter === "unused" && list.length > 0 && (
            <Button variant="danger" size="sm" icon="trash" onClick={() => setDeleting(list)}>
              Delete unused
            </Button>
          )}
        </div>
      </header>

      {duplicateCount > 0 && (
        <p className="flex items-center gap-2 rounded-md border px-4 py-3 text-secondary text-sm">
          <Icon name="sparkle" size="nav" className="text-tertiary" />
          <span className="flex-1">{plural(duplicateCount, "possible duplicate")}</span>
          <Button size="sm" onClick={() => setSearch({ review: true })}>
            Review…
          </Button>
        </p>
      )}

      {selection.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md bg-hover px-3 py-2">
          <ClearSelectionShortcut onClear={clearSelection} />
          <span className="flex-1 text-secondary text-sm">
            {plural(selection.length, "tag")} selected
          </span>
          {suggestedSelection.length > 0 && (
            <>
              <Button
                size="sm"
                icon="check"
                onClick={() => acceptTags(suggestedSelection.map((t) => t.id))}
              >
                Accept
              </Button>
              <Button size="sm" onClick={() => rejectTags(suggestedSelection.map((t) => t.id))}>
                Reject
              </Button>
            </>
          )}
          <Button size="sm" onClick={() => setMerging({ sources: selection })}>
            Merge into…
          </Button>
          <Button size="sm" variant="danger" onClick={() => setDeleting(selection)}>
            Delete tags
          </Button>
          <Button size="sm" variant="ghost" kbd="Esc" onClick={clearSelection}>
            Clear
          </Button>
        </div>
      )}

      {tags.isPending ? (
        <Skeleton variant="row" count={8} />
      ) : tags.isError ? (
        <EmptyState
          icon="alert"
          title="Couldn't load tags"
          description={errorMessage(tags.error)}
        />
      ) : list.length === 0 ? (
        <EmptyState
          icon="tag"
          title={filter === "all" ? "No tags yet" : "No tags here"}
          description={
            filter === "unused"
              ? "Every tag is on at least one item."
              : filter === "agents"
                ? "Tags your API keys create show up here until you accept them."
                : "Tag an item, or create a tag to describe what it's for."
          }
        />
      ) : (
        <div className="flex flex-col">
          <TableShortcuts
            tags={list}
            active={active}
            onActive={setActive}
            onToggle={(tag) => toggle(tag)}
            onOpen={openTag}
            onRename={(tag) => setRenaming(tag.id)}
            onMerge={(tag) => setMerging({ sources: selection.length > 0 ? selection : [tag] })}
            onDelete={(tag) => setDeleting(selection.length > 0 ? selection : [tag])}
            onAccept={(tag) => {
              if (tag.status === "suggested") acceptTags([tag.id]);
            }}
          />
          <TagTableHeader />
          <ul aria-label="Tags" className="flex flex-col gap-px pt-1">
            {list.map((tag, index) => (
              <TagTableRow
                key={tag.id}
                name={tag.name}
                selected={selected.has(tag.id)}
                onSelectedChange={(on) => toggle(tag, on)}
                active={index === active}
                suggested={tag.status === "suggested"}
                onFocus={() => setActive(index)}
                nameCell={
                  <TagNameCell
                    key={`${tag.id}-${tag.name}`}
                    tag={tag}
                    editing={renaming === tag.id}
                    onEditingChange={(on) => setRenaming(on ? tag.id : undefined)}
                    onRename={(name) => update.mutateAsync({ id: tag.id, name })}
                    onMergeInto={(existing) => mergeInto(existing, tag)}
                    onAccept={() => acceptTags([tag.id])}
                    onReject={() => rejectTags([tag.id])}
                  />
                }
                descriptionCell={
                  <TagDescriptionCell
                    key={`${tag.id}-${tag.description ?? ""}`}
                    tag={tag}
                    onSave={(description) => update.mutateAsync({ id: tag.id, description })}
                  />
                }
                countCell={
                  <Link
                    to="/tags/$tagName"
                    params={{ tagName: tag.name }}
                    className="text-secondary no-underline hover:underline"
                  >
                    {tag.itemCount}
                  </Link>
                }
                lastUsedLabel={lastUsedLabel(tag)}
                actions={
                  <Menu
                    align="end"
                    trigger={<IconButton icon="more" label={`${tag.name} actions`} size="sm" />}
                    items={[
                      { label: "Rename", kbd: "R", onSelect: () => setRenaming(tag.id) },
                      {
                        label: "Merge into…",
                        icon: "layers",
                        kbd: "M",
                        onSelect: () => setMerging({ sources: [tag] }),
                      },
                      { type: "separator" },
                      {
                        label: "Delete…",
                        icon: "trash",
                        danger: true,
                        onSelect: () => setDeleting([tag]),
                      },
                    ]}
                  />
                }
              />
            ))}
          </ul>
        </div>
      )}

      <NewTagDialog
        open={search.create === true}
        onOpenChange={(open) => setSearch({ create: open ? true : undefined })}
        onUseExisting={openTag}
      />
      <MergeTagsDialog
        state={merging}
        onOpenChange={(open) => {
          if (!open) setMerging(undefined);
        }}
        onMerged={clearSelection}
      />
      <ConfirmDialog
        open={deleting !== undefined}
        onOpenChange={(open) => {
          if (!open) setDeleting(undefined);
        }}
        title={
          deleting?.length === 1 && firstDeleting
            ? firstDeleting.itemCount > 0
              ? `Remove ${firstDeleting.name} from ${plural(firstDeleting.itemCount, "item")}?`
              : `Delete ${firstDeleting.name}?`
            : `Delete ${plural(deleting?.length ?? 0, "tag")}?`
        }
        description={
          deletingItems > 0
            ? `The items stay; only the tags go. You can undo this for a while.`
            : "You can undo this for a while."
        }
        confirmLabel={deleting?.length === 1 ? "Delete tag" : "Delete tags"}
        onConfirm={async () => {
          await remove.mutateAsync((deleting ?? []).map((t) => t.id));
          clearSelection();
        }}
      />
      {search.review === true && (
        <TagDuplicatesPanel
          onClose={() => setSearch({ review: undefined })}
          onMerge={(duplicate) => setMerging({ sources: [duplicate.from], target: duplicate.to })}
        />
      )}
    </section>
  );
}
