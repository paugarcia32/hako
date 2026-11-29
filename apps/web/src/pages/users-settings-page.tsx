import type { AdminUser, Invite, UserRole } from "@hako/schemas";
import { Button, EmptyState, Skeleton, useToast } from "@hako/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AddUserDialog } from "../components/settings/add-user-dialog.js";
import { CreateInviteDialog } from "../components/settings/create-invite-dialog.js";
import { DeleteUserDialog } from "../components/settings/delete-user-dialog.js";
import { InviteTable } from "../components/settings/invite-table.js";
import { ResetUserPasswordDialog } from "../components/settings/reset-user-password-dialog.js";
import { SettingsGroup } from "../components/settings/settings-group.js";
import { SettingsPageHeader } from "../components/settings/settings-page-header.js";
import { UserTable } from "../components/settings/user-table.js";
import { useSession } from "../lib/app-context.js";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { roleNames } from "../lib/user-labels.js";
import type { UsersAdminProps } from "../models/users-admin-props.js";
import {
  adminInvitesQuery,
  adminUsersQuery,
  invalidateAdminInvites,
  invalidateAdminUsers,
} from "../queries/admin-user-queries.js";

export function UsersSettingsPage() {
  const session = useSession();
  if (!session.isAdmin) {
    return (
      <EmptyState
        icon="shield"
        title="Only admins see the users"
        description="Ask an admin of this Hako if you need an account changed."
      />
    );
  }
  return <UsersAdmin currentEmail={session.email} />;
}

function UsersAdmin({ currentEmail }: UsersAdminProps) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const users = useQuery(adminUsersQuery);
  const invites = useQuery(adminInvitesQuery);
  const [adding, setAdding] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [resetting, setResetting] = useState<AdminUser>();
  const [deleting, setDeleting] = useState<AdminUser>();

  const reload = () => invalidateAdminUsers(queryClient).then(() => undefined);

  async function change(work: () => Promise<unknown>, message: string) {
    try {
      await work();
      toast.show({ message, tone: "success" });
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: "danger" });
    }
    await reload();
  }

  async function revoke(invite: Invite) {
    try {
      await hako.admin.invites.revoke(invite.id);
      toast.show({ message: "Revoked the invite", tone: "success" });
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: "danger" });
    }
    await invalidateAdminInvites(queryClient);
  }

  const setRole = (user: AdminUser, role: UserRole) =>
    void change(
      () => hako.admin.users.update(user.id, { role }),
      `${user.name} is now ${role === "admin" ? "an admin" : "a user"}`,
    );
  const setBanned = (user: AdminUser, banned: boolean) =>
    void change(
      () => hako.admin.users.update(user.id, { banned }),
      banned ? `Banned ${user.name} and signed them out` : `Lifted the ban on ${user.name}`,
    );

  return (
    <>
      <SettingsPageHeader
        title="Users"
        description="Everyone with an account on this Hako. Each user has a private library; admins manage the accounts, not what is in them."
        actions={
          <div className="flex gap-2">
            <Button onClick={() => setInviting(true)}>Invite…</Button>
            <Button variant="primary" icon="plus" onClick={() => setAdding(true)}>
              Add user…
            </Button>
          </div>
        }
      />
      {users.isPending && <Skeleton variant="row" count={3} />}
      {users.isError && (
        <p role="alert" className="text-danger text-sm">
          {errorMessage(users.error)}
        </p>
      )}
      {users.data && (
        <UserTable
          users={users.data}
          currentEmail={currentEmail}
          onSetRole={setRole}
          onSetBanned={setBanned}
          onResetPassword={setResetting}
          onDelete={setDeleting}
        />
      )}
      {invites.data && invites.data.length > 0 && (
        <SettingsGroup title="Invites">
          <InviteTable invites={invites.data} onRevoke={(invite) => void revoke(invite)} />
        </SettingsGroup>
      )}
      <CreateInviteDialog
        open={inviting}
        onOpenChange={setInviting}
        onCreated={() => void invalidateAdminInvites(queryClient)}
      />
      <AddUserDialog
        open={adding}
        onOpenChange={setAdding}
        onCreated={(user) => {
          toast.show({
            message: `Added ${user.name} as ${roleNames[user.role].toLowerCase()}`,
            tone: "success",
          });
          void reload();
        }}
      />
      <ResetUserPasswordDialog
        user={resetting}
        onDone={(changed) => {
          if (changed && resetting) {
            toast.show({ message: `Reset the password of ${resetting.name}`, tone: "success" });
          }
          setResetting(undefined);
        }}
      />
      <DeleteUserDialog
        user={deleting}
        onDone={(changed) => {
          if (changed && deleting)
            toast.show({ message: `Deleted ${deleting.name}`, tone: "success" });
          setDeleting(undefined);
          if (changed) void reload();
        }}
      />
    </>
  );
}
