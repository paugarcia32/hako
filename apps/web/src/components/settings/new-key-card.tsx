import type { CreatedApiKey } from "@hako/schemas";
import { Icon, IconButton } from "@hako/ui";
import { CopyField } from "./copy-field.js";

type Props = { created: CreatedApiKey; onDismiss(): void };

export function NewKeyCard({ created, onDismiss }: Props) {
  return (
    <section
      aria-label="New key"
      className="flex flex-col gap-3 rounded-lg border border-strong p-4"
    >
      <div className="flex items-start gap-2">
        <span className="inline-flex pt-0.5 text-success">
          <Icon name="check" size="button" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="text-base-medium text-primary">Created “{created.name}”</h2>
          <p className="text-secondary text-sm">
            Copy it now. Hako only stores a hash, so you won’t see this key again.
          </p>
        </div>
        <IconButton icon="x" label="Dismiss" onClick={onDismiss} />
      </div>
      <div className="pl-6">
        <CopyField label="New API key" value={created.key} hideLabel />
      </div>
    </section>
  );
}
