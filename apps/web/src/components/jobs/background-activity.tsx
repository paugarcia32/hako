import { ActivityIndicator, Popover } from "@hako/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useCommand, useShortcut } from "../../lib/app-context.js";
import { activityLabel } from "../../lib/job-messages.js";
import { jobsSummaryQuery } from "../../queries/job-queries.js";
import { useJobActions } from "../../queries/use-job-actions.js";
import { ActivityPanel } from "./activity-panel.js";

// While the panel is closed only the summary is polled: when its counts move, a job finished.
function useRefreshItemsOnFinish(active: number | undefined, failed: number | undefined) {
  const queryClient = useQueryClient();
  const previous = useRef({ active, failed });
  useEffect(() => {
    const before = previous.current;
    previous.current = { active, failed };
    if (before.active === undefined || active === undefined || failed === undefined) return;
    if (active < before.active || failed > (before.failed ?? 0)) {
      void queryClient.invalidateQueries({ queryKey: ["items"] });
      void queryClient.invalidateQueries({ queryKey: ["item"] });
    }
  }, [active, failed, queryClient]);
}

export function BackgroundActivity() {
  const summary = useQuery(jobsSummaryQuery);
  const navigate = useNavigate();
  const actions = useJobActions();
  const [open, setOpen] = useState(false);
  const data = summary.data;
  const active = data ? data.running + data.queued + data.retrying : undefined;
  useRefreshItemsOnFinish(active, data?.failed);

  const show = () => setOpen(true);
  const viewAll = () => {
    setOpen(false);
    void navigate({ to: "/settings/jobs", search: {} });
  };

  useShortcut("g j", "Show background activity", show);
  useCommand({
    id: "show-background-activity",
    group: "Actions",
    label: "Show background activity",
    icon: "activity",
    keys: "g j",
    run: show,
  });
  useCommand({
    id: "retry-failed-jobs",
    group: "Actions",
    label: "Retry failed jobs",
    icon: "refresh",
    run: () => actions.retryFailed(),
  });
  useCommand({
    id: "go-background-jobs",
    group: "Go to",
    label: "Background jobs",
    icon: "activity",
    run: viewAll,
  });

  const activeLabel = data && activityLabel(data);
  const failed = data?.failed ?? 0;
  // Opened with `g j` while nothing runs, the panel still needs an anchor.
  if (!data || (!activeLabel && failed === 0 && !open)) return null;

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      align="start"
      className="p-3"
      trigger={
        <ActivityIndicator
          {...(activeLabel && { activeLabel })}
          failed={failed}
          aria-label={[activeLabel, failed > 0 && `${failed} failed`].filter(Boolean).join(", ")}
        />
      }
    >
      <ActivityPanel summary={data} onClose={() => setOpen(false)} onViewAll={viewAll} />
    </Popover>
  );
}
