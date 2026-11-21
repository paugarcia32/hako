import { cx } from "../lib/cx.js";
import { Button } from "./button.js";

type Props = {
  range: string;
  count: string;
  onUndo?(): void;
  undoLabel?: string;
  undoing?: boolean;
  undoDisabled?: boolean;
  className?: string;
};

export function SessionHeader({
  range,
  count,
  onUndo,
  undoLabel = "Undo session…",
  undoing,
  undoDisabled,
  className,
}: Props) {
  return (
    <div
      className={cx(
        "sticky top-0 z-10 flex min-h-row-height items-center gap-3 border-b bg-surface py-2",
        className,
      )}
    >
      <h3 className="min-w-0 flex-1 truncate text-sm-medium text-primary">{range}</h3>
      <span className="shrink-0 text-tertiary text-xs">{count}</span>
      {onUndo && (
        <Button
          variant="ghost"
          size="sm"
          icon="undo"
          loading={undoing}
          disabled={undoDisabled}
          onClick={onUndo}
        >
          {undoLabel}
        </Button>
      )}
    </div>
  );
}
