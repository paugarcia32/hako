import { Button } from "@hako/ui";
import { useNavigate } from "@tanstack/react-router";
import { errorMessage } from "../../lib/error-message.js";
import { importStartLabel, importSummaryText } from "../../lib/import-step-text.js";
import { importItemCount } from "../../lib/import-text.js";
import type { ImportFlow } from "../../models/import-flow.js";
import { OpmlImportSetting } from "../feeds/feed-settings.js";
import { ImportFileStep } from "./import-file-step.js";
import { ImportLandingOptions } from "./import-landing-options.js";
import { ImportSourcePicker } from "./import-source-picker.js";
import { ImportStepHeading } from "./import-step-heading.js";

type Props = { flow: ImportFlow };

export function NewImportTab({ flow }: Props) {
  const navigate = useNavigate();
  const detail = flow.detail.data;
  const ready = detail?.status === "ready" ? detail : undefined;
  const counts = ready?.counts;
  const itemCount = counts ? importItemCount(counts, flow.values.duplicates) : 0;

  function start(id: string) {
    flow.start.mutate(id, {
      onSuccess: () => {
        flow.clear();
        void navigate({ to: "/settings/import", search: { tab: "history", import: id } });
      },
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <ImportStepHeading step={1}>Where are they coming from?</ImportStepHeading>
        <ImportSourcePicker value={flow.sourceId} onChange={flow.setSourceId} />
      </section>
      <section className="flex flex-col gap-3">
        <ImportStepHeading step={2}>Choose the file</ImportStepHeading>
        <ImportFileStep flow={flow} />
      </section>
      {ready && counts && (
        <>
          <section className="flex flex-col gap-3">
            <ImportStepHeading step={3}>How should they land?</ImportStepHeading>
            <ImportLandingOptions detail={ready} values={flow.values} onChange={flow.setValues} />
          </section>
          {flow.start.isError && (
            <p role="alert" className="text-danger text-sm">
              {errorMessage(flow.start.error)}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-tertiary text-xs">
              {importSummaryText(counts, flow.values.duplicates)}
            </span>
            <div className="flex gap-2">
              <Button onClick={flow.discard}>Cancel</Button>
              <Button
                variant="primary"
                icon="download"
                disabled={itemCount === 0}
                loading={flow.start.isPending}
                onClick={() => start(ready.id)}
              >
                {importStartLabel(itemCount)}
              </Button>
            </div>
          </div>
        </>
      )}
      <section className="flex flex-col gap-1 border-t pt-6">
        <h2 className="text-secondary text-xs-medium">Feeds</h2>
        <OpmlImportSetting />
      </section>
    </div>
  );
}
