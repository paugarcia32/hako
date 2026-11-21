import type { ItemSummary } from "@hako/schemas";
import { cx, Icon, Input, TagChip, useToast } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { parseTags } from "../../lib/parse-tags.js";
import { tagsQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { SimilarTagsHint } from "../tags/similar-tags-hint.js";

type Props = {
  item: ItemSummary;
  autoFocus?: boolean;
  // Shows an "Add tag" button that opens the field, instead of the field itself.
  collapsed?: boolean;
  className?: string;
};

export function ItemTagsEditor({ item, autoFocus, collapsed, className }: Props) {
  const toast = useToast();
  const tags = useQuery(tagsQuery);
  const [newTags, setNewTags] = useState("");
  const [adding, setAdding] = useState(false);
  const update = useLibraryMutation(
    (next: string[], mutation) => hako.items.update(item.id, { tags: next }, mutation),
    {},
  );
  const accept = useLibraryMutation(hako.tags.accept, {});

  const showError = (err: Error) => toast.show({ message: errorMessage(err), tone: "danger" });

  function save(next: string[]) {
    update.mutate(next, { onError: showError });
  }

  function addNames(names: string[]) {
    const current = new Set(item.tags.map((t) => t.toLowerCase()));
    const added = names.filter((tag) => !current.has(tag.toLowerCase()));
    if (added.length > 0) save([...item.tags, ...added]);
  }

  function addTags(event: FormEvent) {
    event.preventDefault();
    addNames(parseTags(newTags));
    setNewTags("");
  }

  function removeTag(tag: string) {
    save(item.tags.filter((t) => t !== tag));
  }

  function acceptTag(name: string) {
    const tag = tags.data?.find((t) => t.name === name);
    if (tag) accept.mutate([tag.id], { onError: showError });
  }

  return (
    <div className={cx("flex flex-wrap items-center gap-1", className)}>
      {item.tags.map((tag) =>
        item.suggestedTags.includes(tag) ? (
          <TagChip
            key={tag}
            label={tag}
            size="md"
            variant="suggested"
            onAccept={() => acceptTag(tag)}
            onReject={() => removeTag(tag)}
          />
        ) : (
          <TagChip key={tag} label={tag} size="md" onRemove={() => removeTag(tag)} />
        ),
      )}
      {collapsed && !adding ? (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="inline-flex h-control-sm cursor-pointer items-center gap-1 rounded-sm px-2 text-tertiary text-xs transition-colors duration-fast ease-out hover:bg-hover hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring"
        >
          <Icon name="plus" size="nav" />
          Add tag
        </button>
      ) : (
        <div className="flex flex-col gap-1">
          <form onSubmit={addTags}>
            <Input
              size="sm"
              aria-label="Add tags"
              placeholder="Add tag"
              value={newTags}
              autoFocus={autoFocus || collapsed}
              onChange={(e) => setNewTags(e.target.value)}
              onBlur={() => {
                if (collapsed && !newTags.trim()) setAdding(false);
              }}
              className="w-32"
            />
          </form>
          <SimilarTagsHint
            name={parseTags(newTags).at(-1) ?? ""}
            exclude={item.tags}
            onPick={(tag) => {
              const typed = parseTags(newTags).slice(0, -1);
              setNewTags("");
              addNames([...typed, tag.name]);
            }}
          />
        </div>
      )}
    </div>
  );
}
