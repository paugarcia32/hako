import type { ItemSummary } from "@hako/schemas";
import { cx, Input, TagChip, useToast } from "@hako/ui";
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
  className?: string;
};

export function ItemTagsEditor({ item, autoFocus, className }: Props) {
  const toast = useToast();
  const tags = useQuery(tagsQuery);
  const [newTags, setNewTags] = useState("");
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
      <div className="flex flex-col gap-1">
        <form onSubmit={addTags}>
          <Input
            size="sm"
            aria-label="Add tags"
            placeholder="Add tag"
            value={newTags}
            autoFocus={autoFocus}
            onChange={(e) => setNewTags(e.target.value)}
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
    </div>
  );
}
