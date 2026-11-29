import { Icon, IconButton, Menu } from "@hako/ui";
import { formatKeyLastUsed } from "../../lib/api-key-labels.js";
import { formatItemCount } from "../../lib/format.js";
import { roleNames } from "../../lib/user-labels.js";
import type { UserTableProps } from "../../models/user-table-props.js";

const headerClass = "py-2 pr-4 font-medium text-tertiary text-xs";
const cellClass = "block py-1 @2xl:table-cell @2xl:py-3 @2xl:pr-4 @2xl:align-middle";
const pillClass =
  "inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full border border-strong pr-3 pl-2 text-secondary text-xs-medium";

export function UserTable({
  users,
  currentEmail,
  onSetRole,
  onSetBanned,
  onResetPassword,
  onDelete,
}: UserTableProps) {
  const now = new Date();

  return (
    <div className="@container">
      <table
        aria-label="Users"
        className="block w-full border-collapse text-left @2xl:table @2xl:table-fixed"
      >
        <thead className="hidden @2xl:table-header-group">
          <tr className="border-b">
            <th scope="col" className={headerClass}>
              User
            </th>
            <th scope="col" className={`${headerClass} w-32`}>
              Role
            </th>
            <th scope="col" className={`${headerClass} w-28`}>
              Library
            </th>
            <th scope="col" className={`${headerClass} w-40`}>
              Last active
            </th>
            <th scope="col" className={`${headerClass} w-12 pr-0`}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="block @2xl:table-row-group">
          {users.map((user) => {
            const isYou = user.email === currentEmail;
            return (
              <tr key={user.id} className="block border-b py-2 @2xl:table-row @2xl:py-0">
                <td className={cellClass}>
                  <span className="block truncate text-primary text-sm-medium">
                    {user.name}
                    {isYou && <span className="ml-2 text-tertiary text-xs">You</span>}
                  </span>
                  <span className="block truncate text-tertiary text-xs">{user.email}</span>
                </td>
                <td className={cellClass}>
                  <span className={pillClass}>
                    <Icon name={user.role === "admin" ? "shield" : "user"} size="nav" />
                    {roleNames[user.role]}
                  </span>
                  {user.banned && <span className="mt-1.5 block text-danger text-xs">Banned</span>}
                </td>
                <td className={`${cellClass} text-secondary text-sm`}>
                  {formatItemCount(user.itemCount)}
                </td>
                <td className={`${cellClass} text-secondary text-sm`}>
                  {formatKeyLastUsed(user.lastActiveAt, now)}
                </td>
                <td className={`${cellClass} @2xl:pr-0 @2xl:text-right`}>
                  <Menu
                    align="end"
                    trigger={<IconButton icon="more" label={`${user.name} actions`} size="sm" />}
                    items={[
                      user.role === "admin"
                        ? { label: "Make user", onSelect: () => onSetRole(user, "user") }
                        : { label: "Make admin", onSelect: () => onSetRole(user, "admin") },
                      { label: "Reset password…", onSelect: () => onResetPassword(user) },
                      user.banned
                        ? { label: "Lift ban", onSelect: () => onSetBanned(user, false) }
                        : {
                            label: "Ban",
                            disabled: isYou,
                            onSelect: () => onSetBanned(user, true),
                          },
                      { type: "separator" },
                      {
                        label: "Delete user…",
                        danger: true,
                        disabled: isYou,
                        onSelect: () => onDelete(user),
                      },
                    ]}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
