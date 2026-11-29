import { type CreatedInvite, type UserRole, userRoles } from "@hako/schemas";
import { Button, Dialog, Select } from "@hako/ui";
import { useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { roleDescriptions } from "../../lib/user-labels.js";
import type { CreateInviteDialogProps } from "../../models/create-invite-dialog-props.js";
import { CopyField } from "./copy-field.js";

const roleOptions = userRoles.map((value) => ({ value, label: roleDescriptions[value] }));

export function CreateInviteDialog({ open, onOpenChange, onCreated }: CreateInviteDialogProps) {
  const [role, setRole] = useState<UserRole>("user");
  const [created, setCreated] = useState<CreatedInvite>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  function handleOpenChange(next: boolean) {
    if (!next) {
      setRole("user");
      setCreated(undefined);
      setError(undefined);
    }
    onOpenChange(next);
  }

  async function handleCreate() {
    setBusy(true);
    setError(undefined);
    try {
      setCreated(await hako.admin.invites.create({ role }));
      onCreated();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Invite someone"
      description="The link creates one account and works for 7 days. Send it however you like: Hako has no mail server."
    >
      <div className="flex flex-col gap-4">
        {created ? (
          <>
            <CopyField
              label="Invite link"
              value={`${window.location.origin}/invite/${created.token}`}
            />
            <p className="text-tertiary text-xs">
              Hako shows this link only now. If it gets lost, revoke the invite and make another.
            </p>
          </>
        ) : (
          <Select
            label="Role"
            options={roleOptions}
            value={role}
            onValueChange={(next) => setRole(userRoles.find((r) => r === next) ?? "user")}
          />
        )}
        {error && (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          {created ? (
            <Button variant="primary" onClick={() => handleOpenChange(false)}>
              Done
            </Button>
          ) : (
            <>
              <Button onClick={() => handleOpenChange(false)}>Cancel</Button>
              <Button variant="primary" loading={busy} onClick={() => void handleCreate()}>
                Create link
              </Button>
            </>
          )}
        </div>
      </div>
    </Dialog>
  );
}
