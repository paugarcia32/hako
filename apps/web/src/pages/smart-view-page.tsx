import { hasText, normalizeQuery, parseQuery } from "@hako/query";
import { type SmartView, smartViewLayouts, type UpdateSmartView } from "@hako/schemas";
import { Button, EmptyState, Icon, SegmentedControl, Skeleton, useToast } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { Link, useBlocker, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { ItemList } from "../components/items/item-list.js";
import { ViewOptions } from "../components/items/view-options.js";
import { PageHeader } from "../components/layout/page-header.js";
import { FilterBuilder } from "../components/search/filter-builder.js";
import { ConfirmDialog } from "../components/shared/confirm-dialog.js";
import { useOverlays, useShortcut } from "../lib/app-context.js";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { colorToken } from "../lib/smart-view-color.js";
import { smartViewsQuery } from "../queries/library-queries.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";

type Props = { view: SmartView };

const layoutOptions = [
  { value: "list", icon: "list", ariaLabel: "List" },
  { value: "board", icon: "board", ariaLabel: "Board" },
] as const;

function SmartViewScreen({ view }: Props) {
  const toast = useToast();
  const overlays = useOverlays();
  const [draft, setDraft] = useState<string>();
  const update = useLibraryMutation(
    (changes: UpdateSmartView, mutation) => hako.smartViews.update(view.id, changes, mutation),
    {},
  );
  const query = draft ?? view.query;
  const dirty = draft !== undefined;
  const withText = hasText(parseQuery(query));
  const sort = view.sort === "relevance" && !withText ? "newest" : view.sort;
  const blocker = useBlocker({
    shouldBlockFn: () => dirty,
    enableBeforeUnload: dirty,
    withResolver: true,
  });

  function edit(next: string) {
    setDraft(normalizeQuery(next) === view.query ? undefined : next);
  }

  function save(changes: UpdateSmartView) {
    update.mutate(changes, {
      onSuccess: () => {
        if (changes.query !== undefined) setDraft(undefined);
      },
      onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
    });
  }

  useShortcut("v", "Switch list or board", () =>
    save({ layout: view.layout === "list" ? "board" : "list" }),
  );

  const token = colorToken(view.color);

  return (
    <section>
      <PageHeader
        title={view.name}
        icon={
          <span
            className="inline-flex text-secondary"
            style={token ? { color: `var(--${token})` } : undefined}
          >
            <Icon name={view.icon} size="card" />
          </span>
        }
        viewSwitcher={
          <div className="flex items-center gap-1">
            <SegmentedControl
              label="Layout"
              size="sm"
              options={[...layoutOptions]}
              value={view.layout}
              onValueChange={(value) => {
                const layout = smartViewLayouts.find((l) => l === value);
                if (layout && layout !== view.layout) save({ layout });
              }}
            />
            <ViewOptions view={view} canSortByRelevance={withText} />
          </div>
        }
      />
      <div className="mb-6 flex flex-col gap-3">
        <FilterBuilder query={query} onChange={edit} brokenRefs={view.brokenRefs} />
        {dirty && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex-1 text-tertiary text-xs">Unsaved filter changes</span>
            <Button size="sm" variant="ghost" onClick={() => setDraft(undefined)}>
              Discard
            </Button>
            <Button size="sm" onClick={() => overlays.openNewSmartView(query)}>
              Save as new…
            </Button>
            <Button
              size="sm"
              variant="primary"
              loading={update.isPending}
              onClick={() => save({ query })}
            >
              Save
            </Button>
          </div>
        )}
      </div>
      <ItemList
        filter={{ q: query, sort, groupBy: view.groupBy }}
        layout={view.layout}
        {...(withText && { searchQuery: query })}
        emptyTitle="Nothing matches this view"
        emptyDescription="Items that match its filters show up here as you save them."
      />
      <ConfirmDialog
        open={blocker.status === "blocked"}
        onOpenChange={(open) => {
          if (!open && blocker.status === "blocked") blocker.reset();
        }}
        title="Discard unsaved changes?"
        description="The filters you edited on this view haven't been saved."
        confirmLabel="Discard changes"
        onConfirm={async () => {
          if (blocker.status === "blocked") blocker.proceed();
        }}
      />
    </section>
  );
}

export function SmartViewPage() {
  const { viewId } = useParams({ from: "/views/$viewId" });
  const views = useQuery(smartViewsQuery);
  const view = views.data?.find((v) => v.id === viewId);

  if (views.isPending) return <Skeleton variant="row" count={8} />;
  if (views.isError) {
    return (
      <EmptyState
        icon="alert"
        title="Couldn't load the view"
        description={errorMessage(views.error)}
      />
    );
  }
  if (!view) {
    return (
      <EmptyState
        icon="filter"
        title="Smart view not found"
        description="It may have been deleted."
        action={
          <Link to="/" className="text-sm">
            Go to Inbox
          </Link>
        }
      />
    );
  }
  return <SmartViewScreen key={view.id} view={view} />;
}
