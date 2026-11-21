import type { ItemStatus, ItemSummary } from "@hako/schemas";
import {
  Checkbox,
  cx,
  FetchIndicator,
  IconButton,
  ProjectBadge,
  StatusPill,
  TagChip,
  useToast,
} from "@hako/ui";
import { Link } from "@tanstack/react-router";
import { appendFilter } from "../../lib/append-filter.js";
import { errorMessage } from "../../lib/error-message.js";
import { fetchReason } from "../../lib/fetch-error-message.js";
import { fileDetails } from "../../lib/file-details.js";
import { domainOf, formatRowDate } from "../../lib/format.js";
import { hako } from "../../lib/hako-client.js";
import { colorToken } from "../../lib/smart-view-color.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { Favicon } from "./favicon.js";
import { NoteMarkers } from "./note-markers.js";
import { SnippetText } from "./snippet-text.js";

type Props = {
  item: ItemSummary;
  showStatus: boolean;
  searchQuery?: string | undefined;
  selected?: boolean;
  // Some row of the list is selected: checkboxes stay visible.
  selecting?: boolean;
  onSelectedChange?(selected: boolean): void;
};

const maxTags = 2;
const metaLinkClass = "inline-flex rounded-sm no-underline";

export function ItemRow({
  item,
  showStatus,
  searchQuery,
  selected = false,
  selecting = false,
  onSelectedChange,
}: Props) {
  const toast = useToast();
  const setStatus = useLibraryMutation(
    (status: ItemStatus, mutation) => hako.items.update(item.id, { status }, mutation),
    {},
  );
  const remove = useLibraryMutation(
    (_: undefined, mutation) => hako.items.delete(item.id, mutation),
    {
      openTrash: true,
    },
  );
  const busy = setStatus.isPending || remove.isPending;
  const pending = item.fetchStatus === "pending";
  const unread = item.status === "inbox";
  const extraTags = item.tags.length - maxTags;

  const showError = (err: Error) => toast.show({ message: errorMessage(err), tone: "danger" });

  function changeStatus(status: ItemStatus) {
    setStatus.mutate(status, { onError: showError });
  }

  return (
    <li
      className={cx(
        "group/row relative flex flex-col justify-center gap-1 rounded-md px-3 py-2 transition-colors duration-fast ease-out focus-within:bg-hover hover:bg-hover",
        selected && "bg-accent-soft",
      )}
    >
      <div className="flex min-h-5 items-center gap-3">
        <span className="grid size-4 shrink-0 place-items-center">
          {onSelectedChange && (
            <Checkbox
              checked={selected}
              onCheckedChange={onSelectedChange}
              label={`Select ${item.title}`}
              hideLabel
              className={cx(
                "col-start-1 row-start-1",
                !selecting && "opacity-0 focus-within:opacity-100 group-hover/row:opacity-100",
              )}
            />
          )}
          <span
            className={cx(
              "col-start-1 row-start-1 grid place-items-center",
              onSelectedChange &&
                (selecting
                  ? "invisible"
                  : "group-hover/row:invisible group-focus-within/row:invisible"),
            )}
          >
            <Favicon url={item.faviconUrl} type={item.type} />
          </span>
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
            {pending && item.url ? item.url : item.title}
          </Link>
          {!pending && (
            <span className="shrink-0 text-tertiary text-xs">
              {item.siteName ?? (item.url ? domainOf(item.url) : fileDetails(item))}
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
                  <TagChip
                    label={tag}
                    {...(item.suggestedTags.includes(tag) && { variant: "suggested" as const })}
                  />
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
              <ProjectBadge
                name={item.project.name}
                color={colorToken(item.project.color)}
                icon={item.project.icon}
              />
            </Link>
          )}
          {showStatus && <StatusPill status={item.status} />}
        </div>
        <NoteMarkers counts={item.noteCounts} />
        <FetchIndicator
          state={item.fetchStatus}
          compact
          {...(fetchReason(item) && { reason: fetchReason(item) })}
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
            onClick={() => changeStatus("read")}
          />
        )}
        {item.status === "archived" ? (
          <IconButton
            icon="inbox"
            label="Unarchive"
            disabled={busy}
            onClick={() => changeStatus("read")}
          />
        ) : (
          <IconButton
            icon="archive"
            label="Archive"
            disabled={busy}
            onClick={() => changeStatus("archived")}
          />
        )}
        <IconButton
          icon="trash"
          label="Delete"
          disabled={busy}
          onClick={() => remove.mutate(undefined, { onError: showError })}
        />
      </div>
    </li>
  );
}
