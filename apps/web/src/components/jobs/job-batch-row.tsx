import type { JobBatch } from "@hako/schemas";
import { JobRow } from "@hako/ui";
import { useNavigate } from "@tanstack/react-router";
import { batchProgress, batchStatusLine, batchTitle } from "../../lib/job-row-text.js";

type Props = { batch: JobBatch };

export function JobBatchRow({ batch }: Props) {
  const navigate = useNavigate();
  const progress = batchProgress(batch);
  return (
    <JobRow
      state="running"
      title={batchTitle(batch)}
      status={batchStatusLine(batch)}
      {...(progress !== undefined && { progress })}
      onOpen={() =>
        void navigate({ to: "/settings/import", search: { tab: "history", import: batch.id } })
      }
    />
  );
}
