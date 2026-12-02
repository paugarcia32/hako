import {
  type TagListFilter,
  type TagListSort,
  type TagSummary,
  tagListFilters,
  tagListSorts,
} from "@hako/schemas";
import {
  Button,
  Checkbox,
  EmptyState,
  Input,
  Menu,
  RollingNumber,
  SegmentedControl,
  type SegmentOption,
  Skeleton,
  useFoldingItems,
  useToast,
} from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "../components/shared/confirm-dialog.js";
import { MergeTagsDialog } from "../components/tags/merge-tags-dialog.js";
import { NewTagDialog } from "../components/tags/new-tag-dialog.js";
import { TagDuplicatesBar } from "../components/tags/tag-duplicates-bar.js";
import { TagDuplicatesPanel } from "../components/tags/tag-duplicates-panel.js";
import { TagRow } from "../components/tags/tag-row.js";
import { TagTableHead } from "../components/tags/tag-table-head.js";
import { useShortcut } from "../lib/app-context.js";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { plural } from "../lib/tag-labels.js";
import { loadTagListPreference, saveTagListPreference } from "../lib/tag-list-preference.js";
import {
  filterTagsByText,
  selectedItemCount,
  showingLabel,
  tagFilterCounts,
} from "../lib/tag-list-view.js";
import type { MergeDialogState } from "../models/merge-dialog-state.js";
import type { TagsPageSearch } from "../models/tags-page-search.js";
import { tagListQuery, tagsQuery } from "../queries/library-queries.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";

const filterLabels: Record<TagListFilter, string> = {
  all: "All",
  unused: "Unused",
  agents: "Added by agents",
};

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
  const allTags = useQuery(tagsQuery);
  const [text, setText] = useState("");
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

  const loaded = tags.data ?? [];
  const list = filterTagsByText(loaded, text);
  const entries = useFoldingItems(list, `${filter} ${sort} ${text}`);
  const [glowing, setGlowing] = useState<string>();
  const selection = loaded.filter((t) => selected.has(t.id));
  const suggestedSelection = selection.filter((t) => t.status === "suggested");
  const allListed = list.length > 0 && list.every((t) => selected.has(t.id));
  const counts = tagFilterCounts(allTags.data ?? []);
  const filterOptions: SegmentOption[] = tagListFilters.map((value) => ({
    value,
    label: filterLabels[value],
    ...(allTags.isSuccess && { count: counts[value] }),
  }));
  const showing = showingLabel(list.length, loaded.length);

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
    const target = loaded.find((t) => t.id === existing.id);
    setMerging({ sources: [source], ...(target && { target }) });
  }

  function acceptTags(ids: string[]) {
    accept.mutate(ids, { onSuccess: clearSelection, onError: failed });
  }

  function rejectTags(ids: string[]) {
    reject.mutate(ids, { onSuccess: clearSelection, onError: failed });
  }

  const deletingItems = selectedItemCount(deleting ?? []);
  const [firstDeleting] = deleting ?? [];

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-baseline gap-3">
            <h1 className="truncate text-primary text-xl">Tags</h1>
            {allTags.isSuccess && (
              <RollingNumber
                value={plural(allTags.data.length, "tag")}
                className="shrink-0 text-base text-tertiary"
              />
            )}
          </div>
          <p className="max-w-2xl text-base text-secondary">
            Tags say what an item is about. Agents read the descriptions to tag the same way you do.
          </p>
        </div>
        <Button variant="primary" icon="plus" onClick={() => setSearch({ create: true })}>
          New tag
        </Button>
      </header>

      <TagDuplicatesBar onReview={() => setSearch({ review: true })} />

      {selection.length > 0 && (
        <div
          role="toolbar"
          aria-label="Selection"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-accent-soft px-4 py-2"
        >
          <ClearSelectionShortcut onClear={clearSelection} />
          <div className="flex items-center gap-3">
            <Checkbox
              checked={allListed}
              indeterminate={!allListed}
              onCheckedChange={(on) => setSelected(on ? new Set(list.map((t) => t.id)) : new Set())}
              label={allListed ? "Clear selection" : "Select all"}
              hideLabel
            />
            <span className="text-primary text-sm-medium">{selection.length} selected</span>
            <span className="text-tertiary text-xs">
              {plural(selectedItemCount(selection), "item")}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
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
            <Button
              size="sm"
              icon="merge"
              kbd="m"
              onClick={() => setMerging({ sources: selection })}
            >
              Merge into…
            </Button>
            <Button size="sm" variant="danger" icon="trash" onClick={() => setDeleting(selection)}>
              Delete tags
            </Button>
            <Button size="sm" variant="ghost" kbd="Esc" onClick={clearSelection}>
              Clear
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-50 flex-[0_1_20rem]">
          <Input
            icon="search"
            aria-label="Filter tags"
            placeholder="Filter tags"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            label="Show"
            options={filterOptions}
            value={filter}
            onValueChange={(value) => {
              const next = tagListFilters.find((f) => f === value);
              if (next) setSearch({ filter: next });
              clearSelection();
            }}
          />
          <Menu
            align="end"
            trigger={<Button icon="sort">{sortLabels[sort]}</Button>}
            items={tagListSorts.map((option) => ({
              label: sortLabels[option],
              checked: option === sort,
              onSelect: () => setSearch({ sort: option }),
            }))}
          />
          {filter === "unused" && loaded.length > 0 && (
            <Button variant="danger" icon="trash" onClick={() => setDeleting(loaded)}>
              Delete unused
            </Button>
          )}
        </div>
      </div>

      {tags.isPending ? (
        <Skeleton variant="row" count={8} />
      ) : tags.isError ? (
        <EmptyState
          icon="alert"
          title="Couldn't load tags"
          description={errorMessage(tags.error)}
        />
      ) : loaded.length === 0 ? (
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
      ) : list.length === 0 ? (
        <EmptyState
          icon="search"
          title="No tags match"
          description={`Nothing is called like “${text.trim()}”.`}
        />
      ) : (
        <div className="@container flex flex-col">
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
          <TagTableHead />
          <ul aria-label="Tags" className="flex flex-col gap-px pt-1">
            {entries.map(({ item: tag, fold }, index) => (
              <TagRow
                key={`${tag.id}-${tag.name}`}
                tag={tag}
                fold={fold}
                glow={glowing === tag.id}
                onGlowEnd={() => setGlowing(undefined)}
                selected={selected.has(tag.id)}
                active={index === active}
                renaming={renaming === tag.id}
                onSelectedChange={(on) => toggle(tag, on)}
                onFocus={() => setActive(index)}
                onRenamingChange={(on) => setRenaming(on ? tag.id : undefined)}
                onRename={(name) => update.mutateAsync({ id: tag.id, name })}
                onSaveDescription={(description) => update.mutateAsync({ id: tag.id, description })}
                onMerge={() => setMerging({ sources: [tag] })}
                onMergeInto={(existing) => mergeInto(existing, tag)}
                onDelete={() => setDeleting([tag])}
                onAccept={() => acceptTags([tag.id])}
                onReject={() => rejectTags([tag.id])}
              />
            ))}
          </ul>
          {showing && <p className="mx-3 mt-4 text-tertiary text-xs">{showing}</p>}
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
        onMerged={(target) => {
          clearSelection();
          setGlowing(target.id);
        }}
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
