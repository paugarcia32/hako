import type { TagDuplicate } from "@hako/schemas";
import { Button, EmptyState, Icon, SidePanel, Skeleton, useToast } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { duplicateReasonLabel, plural } from "../../lib/tag-labels.js";
import { tagDuplicatesQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";

type Props = { onClose(): void; onMerge(duplicate: TagDuplicate): void };

export function TagDuplicatesPanel({ onClose, onMerge }: Props) {
  const toast = useToast();
  const duplicates = useQuery(tagDuplicatesQuery);
  const dismiss = useLibraryMutation(
    (tagIds: [string, string], mutation) => hako.tags.dismissDuplicate(tagIds, mutation),
    {},
  );

  return (
    <div className="fixed inset-y-0 right-0 z-40 flex max-w-full shadow-dialog">
      <SidePanel
        label="Possible duplicates"
        crumb={<span>Tags · Possible duplicates</span>}
        onClose={onClose}
      >
        {duplicates.isPending ? (
          <Skeleton variant="row" count={4} />
        ) : duplicates.isError ? (
          <EmptyState
            icon="alert"
            title="Couldn't look for duplicates"
            description={errorMessage(duplicates.error)}
          />
        ) : duplicates.data.length === 0 ? (
          <EmptyState icon="checkCircle" tone="done" title="No duplicates left" />
        ) : (
          <ul className="flex flex-col divide-y">
            {duplicates.data.map((duplicate) => (
              <li
                key={`${duplicate.from.id}-${duplicate.to.id}`}
                className="flex flex-col gap-2 py-3"
              >
                <div className="flex items-center gap-2 text-primary text-sm">
                  <span className="min-w-0 truncate">{duplicate.from.name}</span>
                  <Icon name="chevronRight" size="nav" className="shrink-0 text-tertiary" />
                  <span className="min-w-0 truncate">{duplicate.to.name}</span>
                </div>
                <p className="text-tertiary text-xs">
                  {duplicateReasonLabel(duplicate.reason)} ·{" "}
                  {plural(duplicate.from.itemCount, "item")} →{" "}
                  {plural(duplicate.to.itemCount, "item")}
                </p>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => onMerge(duplicate)}>
                    Merge…
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      dismiss.mutate([duplicate.from.id, duplicate.to.id], {
                        onError: (err) =>
                          toast.show({ message: errorMessage(err), tone: "danger" }),
                      })
                    }
                  >
                    Not a duplicate
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SidePanel>
    </div>
  );
}
