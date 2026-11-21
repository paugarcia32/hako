import type { Job, JobsSummary } from "@hako/schemas";
import { Button, IconButton } from "@hako/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useEffect, useRef } from "react";
import { jobListQuery } from "../../queries/job-queries.js";
import { useJobActions } from "../../queries/use-job-actions.js";
import { JobBatchRow } from "./job-batch-row.js";
import { JobListRow } from "./job-list-row.js";

type Props = {
  summary: JobsSummary;
  onClose(): void;
  onViewAll(): void;
};

type SectionProps = { label: string; children: ReactNode };

const hour = 60 * 60 * 1000;

function Section({ label, children }: SectionProps) {
  return (
    <section className="flex flex-col gap-1 border-t pt-3">
      <h3 className="px-2 text-tertiary text-xs">{label}</h3>
      <ul className="flex flex-col">{children}</ul>
    </section>
  );
}

// Polled jobs that leave the active list finished: their items changed.
function useFinishedItems(active: Job[] | undefined) {
  const queryClient = useQueryClient();
  const previous = useRef(new Map<string, string>());
  useEffect(() => {
    if (!active) return;
    const current = new Map<string, string>();
    for (const job of active) {
      if (job.target.kind === "item" && job.target.id) current.set(job.id, job.target.id);
    }
    const finished = [...previous.current].filter(([id]) => !current.has(id));
    previous.current = current;
    if (finished.length === 0) return;
    for (const [, itemId] of finished) {
      void queryClient.invalidateQueries({ queryKey: ["item", itemId] });
    }
    void queryClient.invalidateQueries({ queryKey: ["items"] });
  }, [active, queryClient]);
}

export function ActivityPanel({ summary, onClose, onViewAll }: Props) {
  const active = useQuery(jobListQuery("active"));
  const failed = useQuery(jobListQuery("failed"));
  const done = useQuery(jobListQuery("done"));
  const actions = useJobActions();
  useFinishedItems(active.data?.jobs);

  const now = new Date();
  const activeJobs = active.data?.jobs ?? [];
  const failedJobs = failed.data?.jobs ?? [];
  const recent = (done.data?.jobs ?? []).filter(
    (job) =>
      job.status === "done" &&
      job.finishedAt !== undefined &&
      now.getTime() - new Date(job.finishedAt).getTime() < hour,
  );
  const rowProps = { running: summary.running, now, actions };
  const batches = summary.batches;
  const empty =
    activeJobs.length === 0 &&
    batches.length === 0 &&
    failedJobs.length === 0 &&
    recent.length === 0;
  const loading = active.isPending || failed.isPending || done.isPending;

  return (
    <div className="flex max-h-(--radix-popover-content-available-height) w-panel-width max-w-full flex-col gap-3 overflow-y-auto">
      <header className="flex items-center gap-2 px-2">
        <h2 className="flex-1 text-base-medium text-primary">Background activity</h2>
        {summary.failed > 0 && (
          <Button
            variant="ghost"
            size="sm"
            icon="refresh"
            loading={actions.retryingFailed}
            onClick={() => actions.retryFailed()}
          >
            Retry failed
          </Button>
        )}
        <IconButton icon="x" size="sm" label="Close" onClick={onClose} />
      </header>

      {empty && !loading && <p className="px-2 py-4 text-tertiary text-sm">Nothing running</p>}

      {(activeJobs.length > 0 || batches.length > 0) && (
        <Section label={`In progress · ${summary.running + summary.queued + summary.retrying}`}>
          {batches.map((batch) => (
            <JobBatchRow key={batch.id} batch={batch} />
          ))}
          {activeJobs.map((job) => (
            <JobListRow key={job.id} job={job} {...rowProps} />
          ))}
        </Section>
      )}

      {failedJobs.length > 0 && (
        <Section label={`Failed · ${summary.failed}`}>
          {failedJobs.map((job) => (
            <JobListRow key={job.id} job={job} {...rowProps} />
          ))}
        </Section>
      )}

      {recent.length > 0 && (
        <Section label="Done · last hour">
          {recent.map((job) => (
            <JobListRow key={job.id} job={job} {...rowProps} />
          ))}
        </Section>
      )}

      <footer className="flex items-center gap-2 border-t px-2 pt-3 text-tertiary text-xs">
        <span className="flex-1">
          {summary.workers} {summary.workers === 1 ? "worker" : "workers"} · queue is local to this
          server
        </span>
        <Button variant="link" size="sm" onClick={onViewAll}>
          View all jobs
        </Button>
      </footer>
    </div>
  );
}
