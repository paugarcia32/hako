import { Button, Icon, TagChip, useToast } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { plural } from "../../lib/tag-labels.js";
import { tagDuplicatesQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";

type Props = { onReview(): void };

const maxPairs = 4;

export function TagDuplicatesBar({ onReview }: Props) {
  const toast = useToast();
  const duplicates = useQuery(tagDuplicatesQuery);
  const dismiss = useLibraryMutation(
    (tagIds: [string, string], mutation) => hako.tags.dismissDuplicate(tagIds, mutation),
    {},
  );
  const pairs = duplicates.data ?? [];
  if (pairs.length === 0) return null;
  const shown = pairs.slice(0, maxPairs);

  async function dismissAll() {
    try {
      await Promise.all(shown.map((pair) => dismiss.mutateAsync([pair.from.id, pair.to.id])));
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: "danger" });
    }
  }

  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-strong py-2 pr-2 pl-3"
    >
      <Icon name="merge" size="button" className="text-secondary" />
      <span className="text-primary text-sm-medium">
        {plural(pairs.length, "possible duplicate")}
      </span>
      <ul className="flex min-w-0 flex-[1_1_20rem] flex-wrap items-center gap-x-4 gap-y-2">
        {shown.map((pair) => (
          <li
            key={`${pair.from.id}-${pair.to.id}`}
            className="inline-flex items-center gap-1 text-tertiary text-xs"
          >
            <TagChip label={pair.from.name} />
            <Icon name="arrowRight" size="nav" />
            <TagChip label={pair.to.name} />
          </li>
        ))}
        {pairs.length > maxPairs && (
          <li className="text-tertiary text-xs">+{pairs.length - maxPairs} more</li>
        )}
      </ul>
      <Button size="sm" onClick={onReview}>
        Review…
      </Button>
      <Button
        size="sm"
        variant="ghost"
        loading={dismiss.isPending}
        onClick={() => void dismissAll()}
      >
        Dismiss
      </Button>
    </div>
  );
}
