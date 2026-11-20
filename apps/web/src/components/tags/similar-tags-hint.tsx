import type { TagSummary } from "@hako/schemas";
import { Button } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useDeferredValue } from "react";
import { similarTagsQuery } from "../../queries/library-queries.js";

type Props = {
  name: string;
  // Tags already on the item: no point suggesting them.
  exclude?: string[];
  onPick(tag: TagSummary): void;
};

export function SimilarTagsHint({ name, exclude = [], onPick }: Props) {
  const typed = useDeferredValue(name.trim());
  const similar = useQuery(similarTagsQuery(typed));
  const excluded = new Set(exclude.map((t) => t.toLowerCase()));
  const tags = (similar.data ?? []).filter((t) => !excluded.has(t.name.toLowerCase()));
  if (typed.length === 0 || tags.length === 0) return null;
  const exact = tags.find((t) => t.name.toLowerCase() === typed.toLowerCase());

  return (
    <p className="flex flex-wrap items-center gap-1 text-secondary text-xs" role="status">
      {exact ? "Already exists:" : "Did you mean"}
      {tags.map((tag, index) => (
        <span key={tag.id} className="inline-flex items-center">
          <Button variant="link" size="sm" onClick={() => onPick(tag)}>
            {tag.name}
          </Button>
          {index < tags.length - 1 ? "," : exact ? "" : "?"}
        </span>
      ))}
    </p>
  );
}
