import type { TrashedItemDetail } from "@hako/schemas";
import {
  Button,
  EmptyState,
  Icon,
  ProjectBadge,
  Skeleton,
  StatusPill,
  TagChip,
  TypeIcon,
  useToast,
} from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { Favicon } from "../components/items/favicon.js";
import { MarkdownContent } from "../components/items/markdown-content.js";
import { errorMessage } from "../lib/error-message.js";
import { domainOf } from "../lib/format.js";
import { hako } from "../lib/hako-client.js";
import { colorToken } from "../lib/smart-view-color.js";
import { deletedLabel, purgeLabel } from "../lib/trash-labels.js";
import { settingsQuery, trashedItemQuery } from "../queries/library-queries.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";

type Props = { item: TrashedItemDetail };

function TrashedItemView({ item }: Props) {
  const navigate = useNavigate();
  const toast = useToast();
  const settings = useQuery(settingsQuery);
  const restore = useLibraryMutation(
    (_: undefined, mutation) => hako.trash.restore({ itemIds: [item.id] }, mutation),
    {},
  );
  const days = settings.data?.trashRetentionDays;
  const purgeAt =
    typeof days === "number"
      ? new Date(new Date(item.deletedAt).getTime() + days * 24 * 60 * 60 * 1000).toISOString()
      : undefined;
  const purge = purgeLabel(purgeAt);

  function restoreItem() {
    restore.mutate(undefined, {
      onSuccess: () => void navigate({ to: "/items/$itemId", params: { itemId: item.id } }),
      onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
    });
  }

  return (
    <article className="flex max-w-reader-measure flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3 rounded-md border px-4 py-3">
        <Icon name="trash" size="nav" className="text-tertiary" />
        <p className="min-w-0 flex-1 text-secondary text-sm">
          In trash · {deletedLabel(item.deletedAt)}
          {purge && ` · ${purge}`}
        </p>
        <Button variant="primary" size="sm" loading={restore.isPending} onClick={restoreItem}>
          Restore
        </Button>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2 text-tertiary text-xs">
          <Favicon url={item.faviconUrl} type={item.type} />
          <span className="truncate">{item.siteName ?? domainOf(item.url)}</span>
        </div>
        <h1 className="text-primary text-reader-h1">{item.title}</h1>
        <a
          href={item.url}
          target="_blank"
          rel="noreferrer"
          className="w-fit max-w-full truncate font-mono text-accent text-mono-xs underline-offset-2 hover:underline"
        >
          {item.url}
        </a>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <TypeIcon type={item.type} showLabel />
        <StatusPill status={item.status} />
        {item.project && (
          <ProjectBadge
            name={item.project.name}
            color={colorToken(item.project.color)}
            icon={item.project.icon}
          />
        )}
        {item.tags.map((tag) => (
          <TagChip key={tag} label={tag} />
        ))}
      </div>

      {item.contentMd && <MarkdownContent markdown={item.contentMd} />}
    </article>
  );
}

export function TrashedItemPage() {
  const { itemId } = useParams({ from: "/trash/items/$itemId" });
  const item = useQuery(trashedItemQuery(itemId));
  if (item.isPending) return <Skeleton variant="text" lines={8} />;
  if (item.isError) {
    return (
      <EmptyState
        icon="trash"
        title="Not in the trash"
        description="It was restored or deleted forever."
      />
    );
  }
  return <TrashedItemView item={item.data} />;
}
