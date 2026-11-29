import { Button, Icon } from "@hako/ui";
import { formatShortDate } from "../../lib/format.js";
import { inviteStatusText } from "../../lib/invite-labels.js";
import { roleNames } from "../../lib/user-labels.js";
import type { InviteTableProps } from "../../models/invite-table-props.js";

const headerClass = "py-2 pr-4 font-medium text-tertiary text-xs";
const cellClass = "block py-1 @2xl:table-cell @2xl:py-3 @2xl:pr-4 @2xl:align-middle";

export function InviteTable({ invites, onRevoke }: InviteTableProps) {
  const now = new Date();

  return (
    <div className="@container">
      <table
        aria-label="Invites"
        className="block w-full border-collapse text-left @2xl:table @2xl:table-fixed"
      >
        <thead className="hidden @2xl:table-header-group">
          <tr className="border-b">
            <th scope="col" className={`${headerClass} w-32`}>
              Role
            </th>
            <th scope="col" className={headerClass}>
              Status
            </th>
            <th scope="col" className={`${headerClass} w-28`}>
              Created
            </th>
            <th scope="col" className={`${headerClass} w-24 pr-0`}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="block @2xl:table-row-group">
          {invites.map((invite) => (
            <tr key={invite.id} className="block border-b py-2 @2xl:table-row @2xl:py-0">
              <td className={`${cellClass} text-secondary text-sm`}>
                <span className="inline-flex items-center gap-1">
                  <Icon name={invite.role === "admin" ? "shield" : "user"} size="nav" />
                  {roleNames[invite.role]}
                </span>
              </td>
              <td
                className={`${cellClass} text-sm ${invite.status === "pending" ? "text-primary" : "text-tertiary"}`}
              >
                {inviteStatusText(invite, now)}
              </td>
              <td className={`${cellClass} text-tertiary text-xs`}>
                {formatShortDate(invite.createdAt, now)}
              </td>
              <td className={`${cellClass} @2xl:pr-0 @2xl:text-right`}>
                {invite.status === "pending" && (
                  <Button variant="danger" size="sm" onClick={() => onRevoke(invite)}>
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
