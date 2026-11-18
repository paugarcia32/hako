import { Button, useToast } from "@hako/ui";

type Props = { label: string; value: string };

export function CopyField({ label, value }: Props) {
  const toast = useToast();

  async function copy() {
    await navigator.clipboard.writeText(value);
    toast.show({ message: `Copied ${label.toLowerCase()}`, tone: "success" });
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
