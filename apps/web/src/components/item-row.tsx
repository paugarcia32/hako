import type { ItemStatus, ItemSummary } from "@hako/schemas";
import { FetchIndicator, IconButton, ProjectBadge, StatusPill, TagChip, useToast } from "@hako/ui";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { appendFilter } from "../lib/append-filter.js";
import { errorMessage } from "../lib/error-message.js";
import { fetchErrorMessage } from "../lib/fetch-error-message.js";
import { domainOf, formatRowDate } from "../lib/format.js";
import { hako } from "../lib/hako-client.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";
import { ConfirmDialog } from "./confirm-dialog.js";
import { Favicon } from "./favicon.js";
import { SnippetText } from "./snippet-text.js";

type Props = { item: ItemSummary; showStatus: boolean; searchQuery?: string | undefined };

const maxTags = 2;
const metaLinkClass = "inline-flex rounded-sm no-underline";

export function ItemRow({ item, showStatus, searchQuery }: Props) {
  const toast = useToast();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const setStatus = useLibraryMutation((status: ItemStatus) =>
    hako.items.update(item.id, { status }),
  );
  const remove = useLibraryMutation(() => hako.items.delete(item.id));
  const busy = setStatus.isPending || remove.isPending;
  const pending = item.fetchStatus === "pending";
  const unread = item.status === "inbox";
  const extraTags = item.tags.length - maxTags;

  function changeStatus(status: ItemStatus, done: string) {
    setStatus.mutate(status, {
      onSuccess: () => toast.show({ message: done, tone: "success" }),
      onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
    });
  }

  return (
    <li className="group/row relative flex flex-col justify-center gap-1 rounded-md px-3 py-2 transition-colors duration-fast ease-out focus-within:bg-hover hover:bg-hover">
      <div className="flex min-h-5 items-center gap-3">
        <span className="grid size-4 shrink-0 place-items-center">
          <Favicon url={item.faviconUrl} type={item.type} />
        </span>
        <div className="flex min-w-0 flex-1 items-baseline gap-2">
          <Link
            to="/items/$itemId"
            params={{ itemId: item.id }}
            search={{}}
            className={
              pending
                ? "min-w-0 truncate font-mono text-mono-xs text-tertiary no-underline"
                : `min-w-0 animate-fade-in truncate no-underline ${unread ? "text-primary text-sm-medium" : "text-secondary text-sm"}`
            }
          >
            {pending ? item.url : item.title}
          </Link>
          {!pending && (
            <span className="shrink-0 text-tertiary text-xs">
              {item.siteName ?? domainOf(item.url)}
            </span>
          )}
        </div>
        <div className="hidden shrink-0 items-center gap-3 sm:flex">
          {item.tags.length > 0 && (
            <span className="flex items-center gap-1">
              {item.tags.slice(0, maxTags).map((tag) => (
                <Link
                  key={tag}
                  className={metaLinkClass}
                  {...(searchQuery === undefined
                    ? { to: "/tags/$tagName", params: { tagName: tag } }
                    : { to: "/search", search: { q: appendFilter(searchQuery, "tag", tag) } })}
                >
                  <TagChip label={tag} />
                </Link>
              ))}
              {extraTags > 0 && <span className="text-tertiary text-xs">+{extraTags}</span>}
            </span>
          )}
          {item.project && (
            <Link
              className={metaLinkClass}
              {...(searchQuery === undefined
                ? { to: "/projects/$projectId", params: { projectId: item.project.id } }
                : {
                    to: "/search",
                    search: { q: appendFilter(searchQuery, "project", item.project.name) },
                  })}
            >
              <ProjectBadge name={item.project.name} />
            </Link>
          )}
          {showStatus && <StatusPill status={item.status} />}
        </div>
        <FetchIndicator
          state={item.fetchStatus}
          compact
          {...(item.fetchStatus === "failed" && { reason: fetchErrorMessage(item.fetchError) })}
        />
        <span className="min-w-12 shrink-0 text-right text-tertiary text-xs tabular-nums">
          {formatRowDate(item.createdAt)}
        </span>
      </div>
      {item.snippets?.map((snippet) => (
        <div key={`${snippet.headingPath}:${snippet.text}`} className="pl-7">
          <SnippetText snippet={snippet} />
        </div>
      ))}
      <div className="pointer-events-none absolute top-1 right-2 flex gap-0.5 rounded-md bg-hover pl-4 opacity-0 transition-opacity duration-fast ease-out group-focus-within/row:pointer-events-auto group-focus-within/row:opacity-100 group-hover/row:pointer-events-auto group-hover/row:opacity-100">
        {item.status === "inbox" && (
          <IconButton
            icon="check"
            label="Mark read"
            disabled={busy}
            onClick={() => changeStatus("read", "Marked read")}
          />
        )}
        {item.status === "archived" ? (
          <IconButton
            icon="inbox"
            label="Unarchive"
            disabled={busy}
            onClick={() => changeStatus("read", "Unarchived")}
          />
        ) : (
          <IconButton
            icon="archive"
            label="Archive"
            disabled={busy}
            onClick={() => changeStatus("archived", "Archived")}
          />
        )}
        <IconButton
          icon="trash"
          label="Delete"
          disabled={busy}
          onClick={() => setConfirmingDelete(true)}
        />
      </div>
      <ConfirmDialog
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        title={`Delete "${item.title}"?`}
        description="This removes the item and its saved content. It cannot be undone."
        confirmLabel="Delete item"
        onConfirm={() => remove.mutateAsync()}
      />
    </li>
  );
}
