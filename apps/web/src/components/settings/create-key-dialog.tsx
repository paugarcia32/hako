import { type AccessLevel, accessLevels, type CreatedApiKey } from "@hako/schemas";
import { Button, Checkbox, Dialog, Input, Select } from "@hako/ui";
import { type FormEvent, useState } from "react";
import { canDeleteHelp, levelDescriptions } from "../../lib/access-level-labels.js";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { CopyField } from "./copy-field.js";

type Props = { open: boolean; onOpenChange(open: boolean): void; onCreated(): Promise<void> };

const levelOptions = accessLevels.map((value) => ({ value, label: levelDescriptions[value] }));

export function CreateKeyDialog({ open, onOpenChange, onCreated }: Props) {
  const [name, setName] = useState("");
  const [level, setLevel] = useState<AccessLevel>("read");
  const [canDelete, setCanDelete] = useState(false);
  const [created, setCreated] = useState<CreatedApiKey>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  function handleOpenChange(next: boolean) {
    if (!next) {
      setName("");
      setLevel("read");
      setCanDelete(false);
      setCreated(undefined);
      setError(undefined);
    }
    onOpenChange(next);
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      setCreated(
        await hako.apiKeys.create({ name, level, canDelete: level === "reorganize" && canDelete }),
      );
      await onCreated();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    return (
      <Dialog
        open={open}
        onOpenChange={handleOpenChange}
        title={`Key created: ${created.name}`}
        description="Copy it now. It will not be shown again."
        actions={
          <Button variant="primary" onClick={() => handleOpenChange(false)}>
            Done
          </Button>
        }
      >
        <CopyField label="API key" value={created.key} />
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Create API key"
      description="Each key has a level: reorganize includes add, which includes read."
    >
      <form onSubmit={handleCreate} className="flex flex-col gap-4">
        <Input
          label="Name"
          placeholder="Laptop CLI"
          required
          maxLength={32}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Select
          label="Level"
          options={levelOptions}
          value={level}
          onValueChange={(next) => setLevel(accessLevels.find((l) => l === next) ?? "read")}
        />
        {level === "reorganize" && (
          <div className="flex flex-col gap-1">
            <Checkbox checked={canDelete} onCheckedChange={setCanDelete} label="Can delete" />
            <p className="pl-6 text-tertiary text-xs">{canDeleteHelp}</p>
          </div>
        )}
        {error && (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button onClick={() => handleOpenChange(false)}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy}>
            Create key
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
