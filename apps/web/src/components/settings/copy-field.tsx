import { Button, Icon, type IconSize, Swap, VisuallyHidden } from "@hako/ui";
import { useEffect, useId, useState } from "react";

type Props = { label: string; value: string; hideLabel?: boolean };

export function CopyField({ label, value, hideLabel }: Props) {
  const inputId = useId();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
  }

  const copyLabel = (iconSize: IconSize) => (
    <Swap
      swapped={copied}
      from={
        <>
          <Icon name="copy" size={iconSize} />
          Copy
        </>
      }
      to={
        <>
          <Icon name="check" size={iconSize} className="drawn-check text-success" />
          Copied
        </>
      }
    />
  );
  const status = (
    <span role="status" className="sr-only">
      {copied ? `Copied ${label.toLowerCase()}` : ""}
    </span>
  );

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
        <Button aria-label={`Copy ${label.toLowerCase()}`} onClick={() => void copy()}>
          {copyLabel("button")}
        </Button>
        {status}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <p className="text-primary text-xs-medium">{label}</p>
      <div className="flex items-start gap-2">
        <code className="min-w-0 flex-1 whitespace-pre-wrap break-all rounded-sm border bg-app px-2 py-1 font-mono text-mono-xs text-primary">
          {value}
        </code>
        <Button size="sm" aria-label={`Copy ${label.toLowerCase()}`} onClick={() => void copy()}>
          {copyLabel("nav")}
        </Button>
        {status}
      </div>
    </div>
  );
}
