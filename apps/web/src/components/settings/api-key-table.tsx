import type { ApiKeySummary } from "@hako/schemas";
import { Button, Icon, Switch } from "@hako/ui";
import { canDeleteHelp, levelIcons, levelNames } from "../../lib/access-level-labels.js";
import { formatKeyCreated, formatKeyLastUsed, keyNotes } from "../../lib/api-key-labels.js";
import { formatShortDate } from "../../lib/format.js";
import type { ApiKeyTableProps } from "../../models/api-key-table-props.js";

const headerClass = "py-2 pr-4 font-medium text-tertiary text-xs";
const cellClass = "block py-1 @2xl:table-cell @2xl:py-3 @2xl:pr-4 @2xl:align-middle";

export function ApiKeyTable({
  label,
  keys,
  revoked = false,
  recentActions,
  onCanDeleteChange,
  onRevoke,
}: ApiKeyTableProps) {
  const now = new Date();
  const notes = (apiKey: ApiKeySummary) =>
    revoked ? [] : keyNotes(apiKey, recentActions.get(apiKey.id) ?? 0, now);

  return (
    <div className="@container">
      <table
        aria-label={label}
        className="block w-full border-collapse text-left @2xl:table @2xl:table-fixed"
      >
        <thead className="hidden @2xl:table-header-group">
          <tr className="border-b">
            <th scope="col" className={headerClass}>
              Name
            </th>
            <th scope="col" className={`${headerClass} w-36`}>
              Permission
            </th>
            <th scope="col" className={`${headerClass} w-24`}>
              Created
            </th>
            <th scope="col" className={`${headerClass} w-44`}>
              Last used
            </th>
            <th scope="col" className={`${headerClass} w-24 pr-0`}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="block @2xl:table-row-group">
          {keys.map((apiKey) => (
            <tr key={apiKey.id} className="block border-b py-2 @2xl:table-row @2xl:py-0">
              <td className={cellClass}>
                <span className="block truncate text-primary text-sm-medium">{apiKey.name}</span>
                {apiKey.start && (
                  <span className="block font-mono text-mono-xs text-tertiary">
                    {apiKey.start}…
                  </span>
                )}
              </td>
              <td className={cellClass}>
                <span className="inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full border border-strong pr-3 pl-2 text-secondary text-xs-medium">
                  <Icon name={levelIcons[apiKey.level]} size="nav" />
                  {levelNames[apiKey.level]}
                </span>
                {apiKey.level === "reorganize" && !revoked && (
                  <span
                    title={canDeleteHelp}
                    className="mt-1.5 flex items-center gap-2 text-secondary text-xs"
                  >
                    Can delete
                    <Switch
                      aria-label={`${apiKey.name} can delete`}
                      checked={apiKey.canDelete}
                      onCheckedChange={(next) => onCanDeleteChange?.(apiKey, next)}
                    />
                  </span>
                )}
              </td>
              <td className="hidden py-3 pr-4 align-middle text-tertiary text-xs @2xl:table-cell">
                {formatKeyCreated(apiKey.createdAt, now)}
              </td>
              <td className={cellClass}>
                <span className="block text-secondary text-sm">
                  {formatKeyLastUsed(apiKey.lastUsedAt, now)}
                </span>
                {notes(apiKey).map((note) => (
                  <span
                    key={note.text}
                    className={`block text-xs ${note.warning ? "text-warning" : "text-tertiary"}`}
                  >
                    {note.text}
                  </span>
                ))}
              </td>
              <td className={`${cellClass} @2xl:pr-0 @2xl:text-right`}>
                {revoked && apiKey.revokedAt ? (
                  <span className="text-tertiary text-xs">
                    Revoked {formatShortDate(apiKey.revokedAt, now)}
                  </span>
                ) : (
                  <Button variant="danger" size="sm" onClick={() => onRevoke?.(apiKey)}>
                    Revoke
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
