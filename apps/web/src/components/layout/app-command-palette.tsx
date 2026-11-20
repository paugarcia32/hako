import { CommandPalette, type PaletteGroup } from "@hako/ui";
import { useCommandList } from "../../lib/app-context.js";
import { formatKeys } from "../../lib/format-keys.js";

type Props = { open: boolean; onOpenChange(open: boolean): void };

const groupOrder = ["Actions", "Go to", "Smart views", "Projects", "Theme"];

export function AppCommandPalette({ open, onOpenChange }: Props) {
  const commands = useCommandList();

  const labels = [...new Set(commands.map((c) => c.group))].sort(
    (a, b) => rank(a) - rank(b) || a.localeCompare(b),
  );
  const groups: PaletteGroup[] = labels.map((label) => ({
    label,
    items: commands
      .filter((command) => command.group === label)
      .map((command) => ({
        id: command.id,
        label: command.label,
        onSelect: command.run,
        ...(command.icon && { icon: command.icon }),
        ...(command.hint && { hint: command.hint }),
        ...(command.keys && { kbd: formatKeys(command.keys) }),
      })),
  }));

  return <CommandPalette open={open} onOpenChange={onOpenChange} groups={groups} />;
}

function rank(group: string): number {
  const index = groupOrder.indexOf(group);
  return index === -1 ? groupOrder.length : index;
}
