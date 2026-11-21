import type { SessionUndoResponse } from "@hako/schemas";
import { Button, Dialog } from "@hako/ui";

type Props = { skipped: SessionUndoResponse["skipped"]; onClose(): void };

export function SkippedUndosDialog({ skipped, onClose }: Props) {
  return (
    <Dialog
      open={skipped.length > 0}
      onOpenChange={(open) => !open && onClose()}
      title="Some actions were not undone"
      description="They changed since, or can't be undone. The rest of the session was undone."
      actions={<Button onClick={onClose}>Close</Button>}
    >
      <ul className="flex flex-col gap-2">
        {skipped.map((item) => (
          <li key={item.id} className="flex flex-col">
            <span className="text-primary text-sm">{item.label}</span>
            <span className="text-tertiary text-xs">{item.message}</span>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
