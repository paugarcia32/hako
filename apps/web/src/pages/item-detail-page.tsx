import { type ItemDetail, type ItemStatus, type ItemSummary, itemStatuses } from "@hako/schemas";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { Favicon } from "../components/favicon.js";
import { MarkdownContent } from "../components/markdown-content.js";
import {
  buttonClass,
  errorTextClass,
  inputClass,
  secondaryButtonClass,
} from "../components/styles.js";
import { errorMessage } from "../lib/error-message.js";
import { fetchErrorMessage } from "../lib/fetch-error-message.js";
import { domainOf, formatDate } from "../lib/format.js";
import { hako } from "../lib/hako-client.js";
import { parseTags } from "../lib/parse-tags.js";
import { itemQuery, projectsQuery } from "../queries/library-queries.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";

function ItemForm({ item }: { item: ItemSummary }) {
  const navigate = useNavigate();
  const projects = useQuery(projectsQuery);
  const [title, setTitle] = useState(item.title);
  const [status, setStatus] = useState<ItemStatus>(item.status);
  const [projectId, setProjectId] = useState(item.project?.id ?? "");
  const [tags, setTags] = useState(item.tags.join(", "));
  const save = useLibraryMutation(() =>
    hako.items.update(item.id, {
      title,
      status,
      projectId: projectId || null,
      tags: parseTags(tags),
    }),
  );
  const remove = useLibraryMutation(() => hako.items.delete(item.id));

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    await remove.mutateAsync();
    await navigate({ to: "/" });
  }

  const error = save.error ?? remove.error;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block space-y-1">
        <span className="text-sm">Title</span>
        <input
          className={inputClass}
          required
          maxLength={500}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-sm">Project</span>
          <select
            className={inputClass}
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          >
            <option value="">No project</option>
            {projects.data?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-sm">Status</span>
          <select
            className={inputClass}
            value={status}
            onChange={(e) => setStatus(itemStatuses.find((s) => s === e.target.value) ?? status)}
          >
            {itemStatuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block space-y-1">
        <span className="text-sm">Tags</span>
        <input
          className={inputClass}
          placeholder="comma, separated"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
        />
      </label>
      {error && (
        <p role="alert" className={errorTextClass}>
          {errorMessage(error)}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" className={buttonClass} disabled={save.isPending}>
          Save
        </button>
        <button
          type="button"
          className={`${secondaryButtonClass} ml-auto`}
          disabled={remove.isPending}
          onClick={() => void handleDelete().catch(() => undefined)}
        >
          Delete
        </button>
      </div>
    </form>
  );
}

function FetchState({ item }: { item: ItemDetail }) {
  const retry = useLibraryMutation(() => hako.items.refetch(item.id));

  if (item.fetchStatus === "pending") {
    return <p className="animate-pulse text-sm text-stone-500">Fetching the page…</p>;
  }
  if (item.fetchStatus === "failed") {
    return (
      <div className="flex items-center gap-3 rounded-md border border-red-300 bg-red-50 px-4 py-2 text-sm dark:border-red-900 dark:bg-red-950">
        <p className="flex-1">{fetchErrorMessage(item.fetchError)}</p>
        <button
          type="button"
          className={secondaryButtonClass}
          disabled={retry.isPending}
          onClick={() => retry.mutate()}
        >
          Retry
        </button>
        {retry.error && <p className={errorTextClass}>{errorMessage(retry.error)}</p>}
      </div>
    );
  }
  return null;
}

export function ItemDetailPage() {
  const { itemId } = useParams({ from: "/items/$itemId" });
  const { existing } = useSearch({ from: "/items/$itemId" });
  const item = useQuery(itemQuery(itemId));

  if (item.isPending) return <p className="text-sm text-stone-500">Loading…</p>;
  if (item.isError) return <p className={errorTextClass}>{errorMessage(item.error)}</p>;

  const { data } = item;
  return (
    <section className="max-w-2xl space-y-6">
      {existing && (
        <p className="rounded-md border border-sky-300 bg-sky-50 px-4 py-2 text-sm dark:border-sky-800 dark:bg-sky-950">
          This URL was already saved. Here it is.
        </p>
      )}
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-stone-500 text-xs dark:text-stone-400">
          <Favicon url={data.faviconUrl} />
          <span>{data.siteName ?? domainOf(data.url)}</span>
        </div>
        <h1 className="break-words font-semibold text-xl">{data.title}</h1>
        <a
          href={data.url}
          target="_blank"
          rel="noreferrer"
          className="block break-all text-sky-700 text-sm hover:underline dark:text-sky-400"
        >
          {data.url}
        </a>
        <p className="text-stone-500 text-xs dark:text-stone-400">
          Saved {formatDate(data.createdAt)}
          {data.readAt && ` · read ${formatDate(data.readAt)}`}
          {data.archivedAt && ` · archived ${formatDate(data.archivedAt)}`}
        </p>
      </div>
      {data.description && (
        <p className="text-stone-600 text-sm dark:text-stone-300">{data.description}</p>
      )}
      <FetchState item={data} />
      <ItemForm key={data.updatedAt} item={data} />
      {data.contentMd && (
        <article className="border-stone-200 border-t pt-6 dark:border-stone-800">
          <MarkdownContent markdown={data.contentMd} />
        </article>
      )}
    </section>
  );
}
