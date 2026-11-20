import type { NoteCounts } from "@hako/schemas";
import { Icon } from "@hako/ui";

type Props = { counts: NoteCounts | undefined };

// Plain labelled icons, not buttons: cards are links and can't hold controls.
export function NoteMarkers({ counts }: Props) {
  if (!counts) return null;
  const { mine, agents } = counts;
  const agentLabel = agents === 1 ? "1 agent note" : `${agents} agent notes`;
  return (
    <span className="flex shrink-0 items-center gap-1.5 text-xs">
      {mine && (
        <span role="img" aria-label="Has your note" className="inline-flex text-tertiary">
          <Icon name="note" size="nav" />
        </span>
      )}
      {agents > 0 && (
        <span
          role="img"
          aria-label={agentLabel}
          className="inline-flex items-center gap-0.5 text-agent tabular-nums"
        >
          <Icon name="agent" size="nav" />
          {agents > 1 && agents}
        </span>
      )}
    </span>
  );
}
