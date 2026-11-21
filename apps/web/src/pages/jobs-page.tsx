import type { Job, JobListStatus } from "@hako/schemas";
import { Button, EmptyState, Select, Skeleton, Tabs, TabsPanel } from "@hako/ui";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { JobBatchRow } from "../components/jobs/job-batch-row.js";
import { JobListRow } from "../components/jobs/job-list-row.js";
import { errorMessage } from "../lib/error-message.js";
import { jobErrorText, jobTypeLabel } from "../lib/job-messages.js";
import { jobPagesQuery, jobsSummaryQuery } from "../queries/job-queries.js";
import { useJobActions } from "../queries/use-job-actions.js";
import { useRetryLimited } from "../queries/use-retry-limited.js";

type ListProps = { status: JobListStatus; type: string | undefined };
type DetailsProps = { job: Job };

const allTypes = "all";
const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

const emptyCopy: Record<JobListStatus, { title: string; description: string }> = {
  active: {
    title: "Nothing running",
    description: "Fetches and other background work show up here.",
  },
  failed: {
    title: "No failures",
    description: "Jobs that fail for good show up here with a reason.",
  },
  done: { title: "Nothing done yet", description: "Finished jobs are kept for 7 days." },
};

function JobDetails({ job }: DetailsProps) {
  const facts: [string, string][] = [
    ["Type", jobTypeLabel(job.type)],
    ["Attempts", `${job.attempts} of ${job.maxAttempts}`],
    ["Created", dateTime.format(new Date(job.createdAt))],
  ];
  if (job.startedAt) facts.push(["Last started", dateTime.format(new Date(job.startedAt))]);
  if (job.finishedAt) facts.push(["Finished", dateTime.format(new Date(job.finishedAt))]);
  if (job.nextRunAt) facts.push(["Next try", dateTime.format(new Date(job.nextRunAt))]);
  if (job.error) {
    facts.push(["Error", jobErrorText(job.error).explanation]);
    facts.push(["Code", job.error.code]);
    for (const [key, value] of Object.entries(job.error.details ?? {})) {
      facts.push([key, String(value)]);
    }
  }
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 py-2 text-xs">
      {facts.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-tertiary">{label}</dt>
          <dd className="min-w-0 break-words text-secondary">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function JobList({ status, type }: ListProps) {
  const pages = useInfiniteQuery(jobPagesQuery(status, type));
  const summary = useQuery(jobsSummaryQuery);
  const actions = useJobActions();
  const [expanded, setExpanded] = useState<string>();

  if (pages.isPending) return <Skeleton variant="row" count={4} />;
  if (pages.isError) {
    return (
      <p role="alert" className="text-danger text-sm">
        {errorMessage(pages.error)}
      </p>
    );
  }
  const jobs = pages.data.pages.flatMap((page) => page.jobs);
  const batches = status === "active" && !type ? (summary.data?.batches ?? []) : [];
  if (jobs.length === 0 && batches.length === 0) {
    return <EmptyState icon="activity" {...emptyCopy[status]} />;
  }
  const now = new Date();
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col divide-y">
        {batches.map((batch) => (
          <JobBatchRow key={batch.id} batch={batch} />
        ))}
        {jobs.map((job) => (
          <JobListRow
            key={job.id}
            job={job}
            running={summary.data?.running ?? 0}
            now={now}
            actions={actions}
            canCancel
            details={{
              expanded: expanded === job.id,
              onToggle: () => setExpanded(expanded === job.id ? undefined : job.id),
              content: <JobDetails job={job} />,
            }}
          />
        ))}
      </ul>
      {pages.hasNextPage && (
        <Button
          className="self-center"
          loading={pages.isFetchingNextPage}
          onClick={() => void pages.fetchNextPage()}
        >
          Load more
        </Button>
      )}
    </div>
  );
}

export function JobsPage() {
  const search = useSearch({ from: "/settings/jobs" });
  const navigate = useNavigate({ from: "/settings/jobs" });
  const summary = useQuery(jobsSummaryQuery);
  const actions = useJobActions();
  const retryLimited = useRetryLimited();
  const status = search.status ?? "active";
  const counts = summary.data;

  const typeOptions = [
    { value: allTypes, label: "All types" },
    ...[...new Set(["fetch_item", ...Object.keys(counts?.byType ?? {})])].map((value) => ({
      value,
      label: jobTypeLabel(value),
    })),
  ];
  const setSearch = (next: { status?: JobListStatus; type?: string | undefined }) => {
    const merged = { ...search, ...next };
    void navigate({
      search: {
        ...(merged.status && merged.status !== "active" && { status: merged.status }),
        ...(merged.type && { type: merged.type }),
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <Link to="/settings" className="w-fit text-tertiary text-xs no-underline hover:underline">
          Settings
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="flex-1 text-primary text-xl">Background jobs</h1>
          <Select
            aria-label="Job type"
            size="sm"
            className="w-44"
            value={search.type ?? allTypes}
            options={typeOptions}
            onValueChange={(value) => setSearch({ type: value === allTypes ? undefined : value })}
          />
          {(counts?.failed ?? 0) > 0 && (
            <Button
              size="sm"
              icon="refresh"
              loading={actions.retryingFailed}
              onClick={() => actions.retryFailed(search.type)}
            >
              Retry failed
            </Button>
          )}
          {retryLimited.visible && (
            <Button
              size="sm"
              icon="refresh"
              loading={retryLimited.pending}
              onClick={retryLimited.run}
            >
              Retry all limited
            </Button>
          )}
        </div>
        <p className="text-secondary text-sm">
          What the workers are doing, what failed and why. Finished jobs are kept for 7 days,
          failures for 30.
        </p>
      </header>

      <Tabs
        label="Job status"
        value={status}
        onValueChange={(value) => {
          if (value === "active" || value === "failed" || value === "done") {
            setSearch({ status: value });
          }
        }}
        tabs={[
          {
            value: "active",
            label: "Active",
            ...(counts && { count: counts.running + counts.queued + counts.retrying }),
          },
          { value: "failed", label: "Failed", ...(counts && { count: counts.failed }) },
          { value: "done", label: "Done" },
        ]}
      >
        <TabsPanel value={status}>
          <JobList status={status} type={search.type} />
        </TabsPanel>
      </Tabs>
    </div>
  );
}
