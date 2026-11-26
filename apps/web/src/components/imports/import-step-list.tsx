import { Icon, ProgressBar, Spinner } from "@hako/ui";
import type { ReactNode } from "react";
import type { ImportStep } from "../../models/import-step.js";

type Props = {
  steps: ImportStep[];
  // Extra content after the text of a step, such as a link.
  extras?: Partial<Record<ImportStep["key"], ReactNode>>;
};

const keepUsingText = "Keep using Hako: anything you save now is fetched first.";

function StepIcon({ state }: { state: ImportStep["state"] }) {
  if (state === "done") return <Icon name="checkCircle" className="text-success" />;
  if (state === "active") return <Spinner label="In progress" className="text-tertiary" />;
  return <Icon name="clock" className="text-faint" />;
}

export function ImportStepList({ steps, extras }: Props) {
  return (
    <ol className="flex flex-col border-t">
      {steps.map((step) => (
        <li key={step.key} className="flex items-start gap-3 border-b px-4 py-3 last:border-b-0">
          <span className="flex pt-0.5">
            <StepIcon state={step.state} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <span className="text-secondary text-sm">
              <span className="text-primary text-sm-medium">{step.title}</span>
              {step.detail && ` · ${step.detail}`}
              {step.failedText && (
                <>
                  {" · "}
                  <span className="text-danger">{step.failedText}</span>
                </>
              )}
              {extras?.[step.key]}
            </span>
            {step.progress !== undefined && (
              <ProgressBar value={step.progress} label={`${step.title} progress`} />
            )}
            {step.key === "fetch" && step.state === "active" && (
              <span className="text-tertiary text-xs">{keepUsingText}</span>
            )}
          </div>
          {step.progress !== undefined ? (
            <span className="font-mono text-mono-xs text-tertiary">
              {Math.round(step.progress * 100)}%
            </span>
          ) : (
            step.duration && <span className="text-tertiary text-xs">{step.duration}</span>
          )}
        </li>
      ))}
    </ol>
  );
}
