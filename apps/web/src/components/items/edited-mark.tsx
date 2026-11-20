import { Menu } from "@hako/ui";

type Props = {
  // What was edited, for the menu's accessible name: "title", "description", "text".
  field: string;
  onUseFetched(): void;
};

// Shown next to a field the user wrote by hand; a refetch leaves it alone.
export function EditedMark({ field, onUseFetched }: Props) {
  return (
    <Menu
      align="start"
      trigger={
        <button
          type="button"
          aria-label={`The ${field} was edited by hand`}
          className="w-fit cursor-pointer rounded-sm px-1 text-tertiary text-xs transition-colors duration-fast ease-out hover:bg-hover hover:text-secondary"
        >
          Edited
        </button>
      }
      items={[{ label: "Use the fetched value", icon: "refresh", onSelect: onUseFetched }]}
    />
  );
}
