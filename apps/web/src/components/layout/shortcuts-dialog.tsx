import { Dialog, Kbd } from "@hako/ui";
import { useShortcutList } from "../../lib/app-context.js";
import { formatKeys } from "../../lib/format-keys.js";

type Props = { open: boolean; onOpenChange(open: boolean): void };

export function ShortcutsDialog({ open, onOpenChange }: Props) {
  const shortcuts = useShortcutList();
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Keyboard shortcuts">
      <ul className="flex flex-col">
        {shortcuts.map((shortcut) => (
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
