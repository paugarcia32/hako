import type { TagSummary } from "@hako/schemas";
import { Button, cx, Dialog, Icon, Input, Skeleton, TagChip } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { plural } from "../../lib/tag-labels.js";
import type { MergeDialogState } from "../../models/merge-dialog-state.js";
import { tagsQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";

type Props = {
  state: MergeDialogState | undefined;
  onOpenChange(open: boolean): void;
  onMerged?(target: TagSummary): void;
};

const maxOptions = 8;

function MergePreviewText({ sources, target }: { sources: TagSummary[]; target: TagSummary }) {
  const input = { sourceIds: sources.map((s) => s.id), targetId: target.id };
  const preview = useQuery({
    // Outside the "tags" key: after the merge, invalidating it would ask again for gone tags.
    queryKey: ["merge-preview", input],
    gcTime: 0,
    queryFn: ({ signal }) => hako.tags.previewMerge(input, signal),
  });
  if (preview.isPending) return <Skeleton variant="text" lines={3} />;
  if (preview.isError) {
    return <p className="text-danger text-sm">{errorMessage(preview.error)}</p>;
  }
  const { itemsGaining, itemsAlreadyHaving, smartViewsUpdated } = preview.data;
  const names = sources.map((s) => s.name).join(", ");
  return (
    <ul className="flex flex-col gap-1 text-secondary text-sm">
      <li>
        {plural(itemsGaining, "item")} {itemsGaining === 1 ? "gets" : "get"} {target.name}.
        {itemsAlreadyHaving > 0 && ` ${itemsAlreadyHaving} already had it.`}
      </li>
      <li>{names} will be deleted.</li>
      {smartViewsUpdated.length > 0 && (
        <li>{plural(smartViewsUpdated.length, "smart view")} will be updated.</li>
      )}
      <li className="text-tertiary">You can undo this.</li>
    </ul>
  );
}

export function MergeTagsDialog({ state, onOpenChange, onMerged }: Props) {
  const tags = useQuery(tagsQuery);
  const [sources, setSources] = useState<TagSummary[]>([]);
  const [target, setTarget] = useState<TagSummary>();
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string>();
  const merge = useLibraryMutation(hako.tags.merge, {});
  const listId = useId();

  useEffect(() => {
    if (!state) return;
    setSources(state.sources);
    setTarget(state.target);
    setSearch("");
    setError(undefined);
  }, [state]);

  const sourceIds = new Set(sources.map((s) => s.id));
  const query = search.trim().toLowerCase();
  const options = (tags.data ?? [])
    .filter((t) => !sourceIds.has(t.id) && t.name.toLowerCase().includes(query))
    .slice(0, maxOptions);

  function swap() {
    const [source] = sources;
    if (!target || !source || sources.length !== 1) return;
    setSources([target]);
    setTarget(source);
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

  return (
    <Dialog
      open={state !== undefined}
      onOpenChange={onOpenChange}
      title={
        sources.length === 1
          ? `Merge ${sources[0]?.name ?? ""} into…`
          : `Merge ${plural(sources.length, "tag")} into…`
      }
      actions={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!target}
            loading={merge.isPending}
            onClick={() => void confirm()}
          >
            {target ? `Merge into ${target.name}` : "Merge"}
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-1">
        {sources.map((source) => (
          <TagChip key={source.id} label={source.name} size="md" />
        ))}
        <Icon name="chevronRight" size="nav" className="text-tertiary" />
        {target ? (
          <span className="inline-flex items-center gap-1">
            <TagChip label={target.name} size="md" onRemove={() => setTarget(undefined)} />
            {sources.length === 1 && (
              <Button variant="ghost" size="sm" icon="refresh" onClick={swap}>
                Swap
              </Button>
            )}
          </span>
        ) : (
          <span className="text-tertiary text-sm">Pick a tag</span>
        )}
      </div>

      {!target && (
        <div className="flex flex-col gap-1">
          <Input
            label="Merge into"
            icon="search"
            autoFocus
            role="combobox"
            aria-expanded={options.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            placeholder="Search tags"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              const [first] = options;
              if (e.key === "Enter" && first) {
                e.preventDefault();
                setTarget(first);
              }
            }}
          />
          <ul id={listId} aria-label="Tags" className="flex max-h-60 flex-col overflow-auto">
            {options.map((option) => (
              <li key={option.id}>
                <button
                  type="button"
                  onClick={() => setTarget(option)}
                  className={cx(
                    "flex h-8 w-full cursor-pointer items-center gap-2 rounded-sm px-2 text-left text-primary text-sm hover:bg-hover",
                  )}
                >
                  <Icon name="tag" size="nav" className="text-tertiary" />
                  <span className="min-w-0 flex-1 truncate">{option.name}</span>
                  <span className="text-tertiary text-xs tabular-nums">{option.itemCount}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {target && sources.length > 0 && <MergePreviewText sources={sources} target={target} />}
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
    </Dialog>
  );
}
