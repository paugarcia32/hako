import type { TagSummary } from "@hako/schemas";
import { Button, cx, Dialog, Icon, Input, Skeleton, TagChip } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { plural } from "../../lib/tag-labels.js";
import { mergeSummary } from "../../lib/tag-list-view.js";
import type { MergeDialogState } from "../../models/merge-dialog-state.js";
import { tagsQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";

type Props = {
  state: MergeDialogState | undefined;
  onOpenChange(open: boolean): void;
  onMerged?(target: TagSummary): void;
};

const maxOptions = 8;

function MergeSummaryBox({ sources, target }: { sources: TagSummary[]; target: TagSummary }) {
  const input = { sourceIds: sources.map((s) => s.id), targetId: target.id };
  const preview = useQuery({
    // Outside the "tags" key: after the merge, invalidating it would ask again for gone tags.
    queryKey: ["merge-preview", input],
    gcTime: 0,
    queryFn: ({ signal }) => hako.tags.previewMerge(input, signal),
  });
  return (
    <div className="flex flex-col gap-1 rounded-md border p-3 text-secondary text-sm">
      {preview.isPending ? (
        <Skeleton variant="text" lines={2} />
      ) : preview.isError ? (
        <p className="text-danger">{errorMessage(preview.error)}</p>
      ) : (
        <MergeSummaryText summary={mergeSummary(sources, target, preview.data)} />
      )}
      <p className="text-tertiary text-xs">You can undo this from the toast or Agent activity.</p>
    </div>
  );
}

function MergeSummaryText({ summary }: { summary: ReturnType<typeof mergeSummary> }) {
  return (
    <>
      <p>
        <span className="text-primary text-sm-medium">{summary.gaining}</span>
        {summary.gets}
      </p>
      <p>{summary.deleted}</p>
      {summary.smartViews && <p>{summary.smartViews}</p>}
    </>
  );
}

export function MergeTagsDialog({ state, onOpenChange, onMerged }: Props) {
  const tags = useQuery(tagsQuery);
  const [sources, setSources] = useState<TagSummary[]>([]);
  const [target, setTarget] = useState<TagSummary>();
  const [search, setSearch] = useState("");
  const [cursor, setCursor] = useState(0);
  const [error, setError] = useState<string>();
  const merge = useLibraryMutation(hako.tags.merge, {});
  const listId = useId();

  useEffect(() => {
    if (!state) return;
    setSources(state.sources);
    setTarget(state.target);
    setSearch(state.target?.name ?? "");
    setCursor(0);
    setError(undefined);
  }, [state]);

  const sourceIds = new Set(sources.map((s) => s.id));
  const query = search.trim().toLowerCase();
  const options = (tags.data ?? [])
    .filter((t) => !sourceIds.has(t.id) && t.name.toLowerCase().includes(query))
    .slice(0, maxOptions);
  const highlighted = options[Math.min(cursor, options.length - 1)];

  function pick(tag: TagSummary) {
    setTarget(tag);
    setSearch(tag.name);
  }

  function swap() {
    const [source] = sources;
    if (!target || !source || sources.length !== 1) return;
    setSources([target]);
    pick(source);
  }

  async function confirm() {
    if (!target) return;
    setError(undefined);
    try {
      const merged = await merge.mutateAsync({
        sourceIds: sources.map((s) => s.id),
        targetId: target.id,
      });
      onOpenChange(false);
      onMerged?.(merged);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function handleKey(key: string): boolean {
    if (key === "ArrowDown") setCursor(Math.min(cursor + 1, options.length - 1));
    else if (key === "ArrowUp") setCursor(Math.max(cursor - 1, 0));
    else if (key === "Enter" && target && target.name === search) void confirm();
    else if (key === "Enter" && highlighted) pick(highlighted);
    else return false;
    return true;
  }

  return (
    <Dialog
      open={state !== undefined}
      onOpenChange={onOpenChange}
      title={
        sources.length === 1
          ? `Merge ${sources[0]?.name ?? ""}`
          : `Merge ${plural(sources.length, "tag")}`
      }
      actions={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            icon="merge"
            disabled={!target}
            loading={merge.isPending}
            onClick={() => void confirm()}
          >
            {target ? `Merge into ${target.name}` : "Merge"}
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2 text-secondary text-sm">
        {sources.map((source) => (
          <TagChip key={source.id} label={source.name} />
        ))}
        <span>will become</span>
        {target && sources.length === 1 && (
          <Button variant="ghost" size="sm" icon="refresh" onClick={swap}>
            Swap
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <Input
          label="Target tag"
          icon="tag"
          autoFocus
          role="combobox"
          aria-expanded={options.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={highlighted ? `${listId}-${highlighted.id}` : undefined}
          placeholder="Search tags"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setCursor(0);
            if (target && e.target.value !== target.name) setTarget(undefined);
          }}
          onKeyDown={(e) => {
            if (handleKey(e.key)) e.preventDefault();
          }}
        />
        <div
          id={listId}
          role="listbox"
          aria-label="Matching tags"
          className="flex max-h-60 flex-col gap-0.5 overflow-auto pt-1"
        >
          {options.map((option) => (
            <button
              type="button"
              role="option"
              id={`${listId}-${option.id}`}
              aria-selected={option.id === highlighted?.id}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(option)}
              className={cx(
                "flex min-h-row-height w-full cursor-pointer items-center gap-2 rounded-md px-2 text-left hover:bg-hover",
                option.id === highlighted?.id && "bg-hover",
              )}
            >
              <TagChip label={option.name} />
              {option.description && (
                <span className="min-w-0 flex-1 truncate text-tertiary text-xs">
                  {option.description}
                </span>
              )}
              <span className="ml-auto shrink-0 text-tertiary text-xs tabular-nums">
                {plural(option.itemCount, "item")}
              </span>
            </button>
          ))}
          {options.length === 0 && (
            <p className="flex items-center gap-2 px-2 py-2 text-tertiary text-xs">
              <Icon name="search" size="nav" />
              No tag matches “{search.trim()}”.
            </p>
          )}
        </div>
      </div>

      {target && sources.length > 0 && <MergeSummaryBox sources={sources} target={target} />}
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
    </Dialog>
  );
}
