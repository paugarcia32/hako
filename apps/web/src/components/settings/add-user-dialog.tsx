import { minPasswordLength, type UserRole, userRoles } from "@hako/schemas";
import { Button, Dialog, Input, Select } from "@hako/ui";
import { type FormEvent, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { roleDescriptions } from "../../lib/user-labels.js";
import type { AddUserDialogProps } from "../../models/add-user-dialog-props.js";

const roleOptions = userRoles.map((value) => ({ value, label: roleDescriptions[value] }));

export function AddUserDialog({ open, onOpenChange, onCreated }: AddUserDialogProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("user");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  function handleOpenChange(next: boolean) {
    if (!next) {
      setName("");
      setEmail("");
      setPassword("");
      setRole("user");
      setError(undefined);
    }
    onOpenChange(next);
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const created = await hako.admin.users.create({ name, email, password, role });
      handleOpenChange(false);
      onCreated(created);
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
      title="Add user"
      description="They get an empty library of their own. Share the password with them; they can change it in Settings → Profile."
    >
      <form onSubmit={handleCreate} className="flex flex-col gap-4">
        <Input
          label="Name"
          required
          maxLength={64}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          label="Email"
          type="email"
          required
          autoComplete="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="Password"
          type="password"
          required
          minLength={minPasswordLength}
          autoComplete="new-password"
          hint={`At least ${minPasswordLength} characters`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Select
          label="Role"
          options={roleOptions}
          value={role}
          onValueChange={(next) => setRole(userRoles.find((r) => r === next) ?? "user")}
        />
        {error && (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button onClick={() => handleOpenChange(false)}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy}>
            Add user
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
