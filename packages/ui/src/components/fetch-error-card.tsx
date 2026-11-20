import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";
import type { FetchErrorFact } from "../models/fetch-error-fact.js";
import { Icon } from "./icon.js";

type Props = {
  // `pending` shows what the fetch is doing right now; `limited` is quiet (only the link).
  state?: "failed" | "pending" | "limited";
  title: string;
  explanation?: string;
  facts?: FetchErrorFact[];
  actions?: ReactNode;
  className?: string;
};

export function FetchErrorCard({
  state = "failed",
  title,
  explanation,
  facts = [],
  actions,
  className,
}: Props) {
  const failed = state === "failed";
  return (
    <section
      role={failed ? "alert" : "status"}
      className={cx("flex flex-col gap-3 rounded-lg border px-4 py-4", className)}
    >
      <div className="flex items-start gap-3">
        {state === "failed" && (
          <Icon name="alert" size="button" className="mt-0.5 shrink-0 text-danger" />
        )}
        {state === "pending" && (
          <Icon name="loader" size="button" spin className="mt-0.5 shrink-0 text-warning" />
        )}
        {state === "limited" && (
          <Icon name="link" size="button" className="mt-0.5 shrink-0 text-tertiary" />
        )}
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-base-medium text-primary">{title}</h2>
          {explanation && <p className="text-secondary text-sm">{explanation}</p>}
        </div>
      </div>
      {facts.length > 0 && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 pl-7">
          {facts.map((fact) => (
            <div key={fact.label} className="contents">
              <dt className="text-tertiary text-sm">{fact.label}</dt>
              <dd
                className={cx(
                  "font-mono text-mono-xs leading-5",
                  fact.danger ? "text-danger" : "text-secondary",
                )}
              >
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {actions && <div className="flex flex-wrap items-center gap-2 pl-7">{actions}</div>}
    </section>
  );
}
