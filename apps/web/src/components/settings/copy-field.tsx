import { Button, useToast, VisuallyHidden } from "@hako/ui";
import { useId } from "react";

type Props = { label: string; value: string; hideLabel?: boolean };

export function CopyField({ label, value, hideLabel }: Props) {
  const toast = useToast();
  const inputId = useId();

  async function copy() {
    await navigator.clipboard.writeText(value);
    toast.show({ message: `Copied ${label.toLowerCase()}`, tone: "success" });
  }

  if (hideLabel) {
    return (
      <div className="flex items-center gap-2">
        <label htmlFor={inputId}>
          <VisuallyHidden>{label}</VisuallyHidden>
        </label>
        <input
          id={inputId}
          readOnly
          value={value}
          onFocus={(event) => event.currentTarget.select()}
          className="h-8 min-w-0 flex-1 rounded-sm border border-control bg-app px-3 font-mono text-mono-xs text-primary"
        />
        <Button icon="copy" aria-label={`Copy ${label.toLowerCase()}`} onClick={() => void copy()}>
          Copy
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <p className="text-primary text-xs-medium">{label}</p>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 break-all rounded-sm border bg-app px-2 py-1 font-mono text-mono-xs text-primary">
          {value}
        </code>
        <Button
          size="sm"
          icon="copy"
          aria-label={`Copy ${label.toLowerCase()}`}
          onClick={() => void copy()}
        >
          Copy
        </Button>
      </div>
    </div>
  );
}
