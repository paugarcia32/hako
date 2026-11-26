import type { ReactNode } from "react";

type Props = { step: number; children: ReactNode };

export function ImportStepHeading({ step, children }: Props) {
  return (
    <h2 className="flex items-center gap-2 text-base-medium text-primary">
      <span className="grid size-5 shrink-0 place-items-center rounded-full border border-strong text-secondary text-xs-medium">
        {step}
      </span>
      {children}
    </h2>
  );
}
