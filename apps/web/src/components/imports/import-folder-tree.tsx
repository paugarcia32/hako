import type { ImportFolder } from "@hako/schemas";
import { cx } from "@hako/ui";

type Props = { folders: ImportFolder[]; className?: string };
type NodeProps = { folder: ImportFolder; depth: number };

function FolderNode({ folder, depth }: NodeProps) {
  return (
    <li>
      <div
        className="flex items-center gap-2 py-0.5 text-sm"
        style={{ paddingLeft: `${depth * 16}px` }}
      >
        <span className="min-w-0 truncate text-primary">{folder.name}</span>
        {folder.existingProject && (
          <span className="rounded-full border border-strong px-1.5 text-secondary text-xs">
            existing project
          </span>
        )}
        <span className="ml-auto text-tertiary text-xs tabular-nums">{folder.count}</span>
      </div>
      {folder.children.length > 0 && (
        <ul>
          {folder.children.map((child) => (
            <FolderNode key={child.name} folder={child} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function ImportFolderTree({ folders, className }: Props) {
  if (folders.length === 0) return null;
  return (
    <ul
      aria-label="Folders in the file"
      className={cx("overflow-y-auto rounded-md border px-3 py-2", className ?? "max-h-40")}
    >
      {folders.map((folder) => (
        <FolderNode key={folder.name} folder={folder} depth={0} />
      ))}
    </ul>
  );
}
