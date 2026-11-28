import { Dialog, Kbd } from "@hako/ui";
import { useShortcutList } from "../../lib/app-context.js";
import { formatKeys } from "../../lib/format-keys.js";

type Props = { open: boolean; onOpenChange(open: boolean): void };

// Pasting is handled by the paste event, not the registry, so it is listed here by hand.
const pasteRow = { keys: "mod+v", label: "Save a copied link" };

export function ShortcutsDialog({ open, onOpenChange }: Props) {
  const shortcuts = useShortcutList();
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Keyboard shortcuts">
      <ul className="flex flex-col">
        {[...shortcuts, pasteRow].map((shortcut) => (
          <li
            key={shortcut.keys}
            className="flex h-row-height items-center justify-between gap-4 border-b text-secondary text-sm last:border-b-0"
          >
            {shortcut.label}
            <Kbd>{formatKeys(shortcut.keys)}</Kbd>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
