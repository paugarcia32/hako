import { type ItemDetail, itemStatuses, type UpdateItemInput } from "@hako/schemas";
import {
  EmptyState,
  FetchIndicator,
  Icon,
  IconButton,
  Input,
  Menu,
  SegmentedControl,
  type SegmentOption,
  Select,
  Skeleton,
  TagChip,
  Tooltip,
  TypeIcon,
  useToast,
} from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { type FormEvent, type ReactNode, useState } from "react";
import { Favicon } from "../components/favicon.js";
import { ItemFetchCard } from "../components/item-fetch-card.js";
import { MarkdownContent } from "../components/markdown-content.js";
import { SimilarTagsHint } from "../components/similar-tags-hint.js";
import { errorMessage } from "../lib/error-message.js";

import { domainOf, formatDate } from "../lib/format.js";
import { hako } from "../lib/hako-client.js";
import { strategyLabel } from "../lib/job-messages.js";
import { parseTags } from "../lib/parse-tags.js";
import { itemQuery, projectsQuery, tagsQuery } from "../queries/library-queries.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";

type DetailProps = { item: ItemDetail; existing: boolean };
type PropertyProps = { label: string; children: ReactNode };

const noProject = "none";

const statusOptions: SegmentOption[] = [
  { value: "inbox", label: "Inbox", icon: "inbox" },
  { value: "read", label: "Read", icon: "check" },
  { value: "archived", label: "Archived", icon: "archive" },
];

function Property({ label, children }: PropertyProps) {
  return (
    <>
      <dt className="pt-1 text-tertiary text-xs sm:min-w-22">{label}</dt>
      <dd className="flex min-h-6 flex-wrap items-center gap-1 text-secondary text-sm">
        {children}
      </dd>
    </>
  );
}

function ItemDetailView({ item, existing }: DetailProps) {
  const navigate = useNavigate();
  const toast = useToast();
  const projects = useQuery(projectsQuery);
  const tags = useQuery(tagsQuery);
  const accept = useLibraryMutation(hako.tags.accept, {});
  const [title, setTitle] = useState(item.title);
  const [newTags, setNewTags] = useState("");
  const update = useLibraryMutation(
    (patch: UpdateItemInput, mutation) => hako.items.update(item.id, patch, mutation),
    {},
  );
  const retry = useLibraryMutation((_: undefined, mutation) =>
    hako.items.refetch(item.id, mutation),
  );
  const remove = useLibraryMutation(
    (_: undefined, mutation) => hako.items.delete(item.id, mutation),
    {
      openTrash: true,
    },
  );

  function save(patch: UpdateItemInput) {
    update.mutate(patch, {
      onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
    });
  }

  function saveTitle() {
    const trimmed = title.trim();
    if (!trimmed) setTitle(item.title);
    else if (trimmed !== item.title) save({ title: trimmed });
  }

  function addNames(names: string[]) {
    const current = new Set(item.tags.map((t) => t.toLowerCase()));
    const added = names.filter((tag) => !current.has(tag.toLowerCase()));
    if (added.length > 0) save({ tags: [...item.tags, ...added] });
  }

  function addTags(event: FormEvent) {
    event.preventDefault();
    addNames(parseTags(newTags));
    setNewTags("");
  }

  function removeTag(tag: string) {
    save({ tags: item.tags.filter((t) => t !== tag) });
  }

  function acceptTag(name: string) {
    const tag = tags.data?.find((t) => t.name === name);
    if (!tag) return;
    accept.mutate([tag.id], {
      onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
    });
  }

  function deleteItem() {
    remove.mutate(undefined, {
      onSuccess: () => void navigate({ to: "/" }),
      onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
    });
  }

  const projectOptions = [
    { value: noProject, label: "No project" },
    ...(projects.data?.map((p) => ({ value: p.id, label: p.name })) ?? []),
  ];

  return (
    <article className="flex max-w-reader-measure flex-col gap-6">
      <div className="flex items-center gap-2 text-tertiary text-xs">
        <Favicon url={item.faviconUrl} type={item.type} />
        <span className="min-w-0 flex-1 truncate">
          {item.siteName ?? domainOf(item.url)}
          {item.sourceFeed && (
            <>
              {" · From "}
              <Link
                to="/feeds/$feedId"
                params={{ feedId: item.sourceFeed.id }}
                search={{}}
                className="text-secondary no-underline hover:text-primary hover:underline"
              >
                {item.sourceFeed.title}
              </Link>
            </>
          )}
          {item.fetchedVia && item.fetchedVia !== "page" && (
            <> · Fetched via {strategyLabel(item.fetchedVia)}</>
          )}
        </span>
        <Tooltip label="Open original">
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            aria-label="Open original"
            className="inline-grid size-7 place-items-center rounded-md text-secondary transition-colors duration-fast ease-out hover:bg-hover hover:text-primary"
          >
            <Icon name="external" />
          </a>
        </Tooltip>
        {item.fetchStatus === "skipped" && (
          <Menu
            align="end"
            trigger={<IconButton icon="more" label="More actions" />}
            items={[
              {
                label: "Fetch again",
                icon: "refresh",
                onSelect: () =>
                  retry.mutate(undefined, {
                    onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
                  }),
              },
            ]}
          />
        )}
        <IconButton icon="trash" label="Delete" disabled={remove.isPending} onClick={deleteItem} />
      </div>

      {existing && (
        <p className="flex items-center gap-2 rounded-md border px-4 py-3 text-secondary text-sm">
          <Icon name="checkCircle" size="nav" className="text-success" />
          This URL was already saved. Here it is.
        </p>
      )}

      <div className="flex flex-col gap-1">
        <input
          aria-label="Title"
          value={title}
          maxLength={500}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={saveTitle}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") setTitle(item.title);
          }}
          className="-mx-2 rounded-md bg-transparent px-2 py-0.5 text-primary text-reader-h1 outline-none transition-colors duration-fast ease-out hover:bg-hover focus-visible:bg-surface focus-visible:ring-1 focus-visible:ring-focus-ring"
        />
        <a
          href={item.url}
          target="_blank"
          rel="noreferrer"
          className="w-fit max-w-full truncate font-mono text-accent text-mono-xs underline-offset-2 hover:underline"
        >
          {item.url}
        </a>
        {item.description && <p className="mt-2 text-secondary text-sm">{item.description}</p>}
      </div>

      <ItemFetchCard item={item} />

      <dl className="grid grid-cols-1 items-start gap-x-4 gap-y-2 sm:grid-cols-[auto_1fr]">
        <Property label="Project">
          <Select
            aria-label="Project"
            size="sm"
            className="w-56"
            value={item.project?.id ?? noProject}
            options={projectOptions}
            onValueChange={(value) => save({ projectId: value === noProject ? null : value })}
          />
        </Property>
        <Property label="Tags">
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
        </Property>
        <Property label="Status">
          <SegmentedControl
            label="Status"
            size="sm"
            options={statusOptions}
            value={item.status}
            onValueChange={(value) => {
              const status = itemStatuses.find((s) => s === value);
              if (status) save({ status });
            }}
          />
        </Property>
        <Property label="Type">
          <TypeIcon type={item.type} showLabel />
        </Property>
        <Property label="Added">
          {formatDate(item.createdAt)}
          {item.readAt && ` · read ${formatDate(item.readAt)}`}
          {item.archivedAt && ` · archived ${formatDate(item.archivedAt)}`}
        </Property>
        {item.fetchStatus === "ok" && (
          <Property label="Fetch">
            <FetchIndicator state="ok" showOk />
          </Property>
        )}
      </dl>

      {item.contentMd ? (
        <div className="border-t pt-6">
          <MarkdownContent markdown={item.contentMd} />
        </div>
      ) : (
        item.fetchStatus === "pending" && <Skeleton variant="text" lines={6} />
      )}
    </article>
  );
}

export function ItemDetailPage() {
  const { itemId } = useParams({ from: "/items/$itemId" });
  const { existing } = useSearch({ from: "/items/$itemId" });
  const item = useQuery(itemQuery(itemId));

  if (item.isPending) {
    return (
      <div className="flex max-w-reader-measure flex-col gap-6">
        <Skeleton className="h-7 w-3/4" />
        <Skeleton variant="text" lines={5} />
      </div>
    );
  }
  if (item.isError) {
    return (
      <EmptyState
        icon="alert"
        title="Couldn't load this item"
        description={errorMessage(item.error)}
      />
    );
  }
  return <ItemDetailView key={item.data.updatedAt} item={item.data} existing={existing === true} />;
}
