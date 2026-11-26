import { EmptyState, Skeleton } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { importHistory, isImportActive } from "../../lib/import-history.js";
import { importsQuery } from "../../queries/import-queries.js";
import { ActiveImportCard } from "./active-import-card.js";
import { FinishedImportCard } from "./finished-import-card.js";
import { importCardId } from "./import-card.js";
import { OtherImportCard } from "./other-import-card.js";

type Props = { highlightId: string | undefined };

const highlightMs = 2000;

export function ImportHistoryTab({ highlightId }: Props) {
  const imports = useQuery(importsQuery);
  const [highlighted, setHighlighted] = useState<string>();
  const found =
    highlightId !== undefined && imports.data?.imports.some((entry) => entry.id === highlightId);

  useEffect(() => {
    if (!highlightId || !found) return;
    document.getElementById(importCardId(highlightId))?.scrollIntoView({ block: "center" });
    setHighlighted(highlightId);
    const timer = setTimeout(() => setHighlighted(undefined), highlightMs);
    return () => clearTimeout(timer);
  }, [highlightId, found]);

  if (imports.isPending) return <Skeleton variant="card" count={2} media={false} />;
  if (imports.isError) {
    return (
      <p role="alert" className="text-danger text-sm">
        {errorMessage(imports.error)}
      </p>
    );
  }
  const list = importHistory(imports.data.imports);
  if (list.length === 0) {
    return (
      <EmptyState
        title="No imports yet"
        description="Imports you start show up here, with their progress and results."
        icon="download"
      />
    );
  }
  return (
    <ul aria-label="Imports" className="flex flex-col gap-4">
      {list.map((summary) => {
        const isHighlighted = highlighted === summary.id;
        return (
          <li key={summary.id}>
            {isImportActive(summary) ? (
              <ActiveImportCard summary={summary} highlighted={isHighlighted} />
            ) : summary.status === "done" ? (
              <FinishedImportCard summary={summary} highlighted={isHighlighted} />
            ) : (
              <OtherImportCard summary={summary} highlighted={isHighlighted} />
            )}
          </li>
        );
      })}
    </ul>
  );
}
