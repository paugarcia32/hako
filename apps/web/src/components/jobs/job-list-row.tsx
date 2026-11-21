import type { Job } from "@hako/schemas";
import { Button, buttonClassName, IconButton, JobRow, Menu, type MenuEntry } from "@hako/ui";
import type { ReactNode } from "react";
import { hako } from "../../lib/hako-client.js";
import {
  downloadableExportId,
  jobProgress,
  jobStatusLine,
  jobTime,
  jobTitle,
} from "../../lib/job-row-text.js";
import type { useJobActions } from "../../queries/use-job-actions.js";

type Props = {
  job: Job;
  running: number;
  now: Date;
  actions: ReturnType<typeof useJobActions>;
  // The jobs page offers Cancel on queued jobs and expandable details; the panel keeps to failures.
  canCancel?: boolean;
  details?: { expanded: boolean; onToggle(): void; content: ReactNode };
};

export function JobListRow({ job, running, now, actions, canCancel, details }: Props) {
  const { title, mono } = jobTitle(job);
  const isItem = job.target.kind === "item" && job.target.id !== undefined;
  const isImport = job.target.kind === "import" && job.target.id !== undefined;
  const exportId = downloadableExportId(job);
  const failed = job.status === "failed";
  const cancellable = canCancel && (job.status === "queued" || job.status === "retrying");
  const menu: MenuEntry[] = [];
  if (failed) menu.push({ label: "Dismiss", icon: "x", onSelect: () => actions.dismiss(job) });
  if (isItem || isImport) {
    menu.push({
      label: isItem ? "Open item" : "Open import",
      icon: "external",
      onSelect: () => actions.openTarget(job),
    });
  }

  const progress = jobProgress(job);
  const hasButtons = failed || cancellable || details || exportId;
  const buttons = hasButtons ? (
    <>
      {failed && (
        <Button size="sm" icon="refresh" onClick={() => actions.retry(job)}>
          Retry
        </Button>
      )}
      {exportId && (
        <a
          href={hako.exports.fileUrl(exportId)}
          download={title}
          className={buttonClassName("secondary", "sm")}
        >
          Download
        </a>
      )}
      {cancellable && (
        <Button size="sm" variant="ghost" onClick={() => actions.cancel(job)}>
          Cancel
        </Button>
      )}
      {failed && (
        <Menu
          align="end"
          trigger={<IconButton icon="more" size="sm" label={`More actions for ${title}`} />}
          items={menu}
        />
      )}
      {details && (
        <IconButton
          icon={details.expanded ? "chevronDown" : "chevronRight"}
          size="sm"
          label={details.expanded ? `Hide details of ${title}` : `Show details of ${title}`}
          aria-expanded={details.expanded}
          onClick={details.onToggle}
        />
      )}
    </>
  ) : undefined;

  return (
    <JobRow
      state={job.status}
      title={title}
      mono={mono}
      {...(job.status !== "done" && { status: jobStatusLine(job, running, now) })}
      {...(job.status === "done" && job.target.limited && { status: "Only the link" })}
      {...((!failed || details) && { time: jobTime(job, now) })}
      {...(progress !== undefined && job.status === "running" && { progress })}
      {...(buttons && { actions: buttons })}
      {...((isItem || isImport) && { onOpen: () => actions.openTarget(job) })}
    >
      {details?.expanded && details.content}
    </JobRow>
  );
}
