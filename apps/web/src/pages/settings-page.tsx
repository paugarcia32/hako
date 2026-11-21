import {
  type AccessLevel,
  type ApiKeySummary,
  accessLevels,
  type CreatedApiKey,
} from "@hako/schemas";
import {
  Button,
  buttonClassName,
  Checkbox,
  Dialog,
  EmptyState,
  Input,
  Select,
  SettingsRow,
  SettingsSection,
  Skeleton,
  Switch,
  useToast,
} from "@hako/ui";
import { Link, useLocation } from "@tanstack/react-router";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { ExportSetting } from "../components/exports/export-setting.js";
import { FeedList, FeedRefreshSetting, OpmlSetting } from "../components/feeds/feed-settings.js";
import { ImportSetting } from "../components/imports/import-setting.js";
import { AccountSection } from "../components/settings/account-section.js";
import { AgentsSection } from "../components/settings/agents-section.js";
import { ArchiveFallbackSetting } from "../components/settings/archive-fallback-setting.js";
import { ConnectExtension } from "../components/settings/connect-extension.js";
import { CopyField } from "../components/settings/copy-field.js";
import { TrashRetentionSetting } from "../components/settings/trash-retention-setting.js";
import { levelDescriptions } from "../lib/access-level-labels.js";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import type { ApiKeysState } from "../models/api-keys-state.js";

type CreateProps = { open: boolean; onOpenChange(open: boolean): void; onCreated(): Promise<void> };
type RevokeProps = { apiKey: ApiKeySummary | undefined; onDone(revoked: boolean): void };

const levelOptions = accessLevels.map((value) => ({ value, label: levelDescriptions[value] }));

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const canDeleteHelp = "Lets this key move items to the trash. It can never delete them forever.";

function describeKey(key: ApiKeySummary): string {
  return [
    levelDescriptions[key.level],
    key.start && `${key.start}…`,
    `created ${dateFormat.format(new Date(key.createdAt))}`,
    key.lastUsedAt && `last used ${dateFormat.format(new Date(key.lastUsedAt))}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

function CreateKeyDialog({ open, onOpenChange, onCreated }: CreateProps) {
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

function RevokeKeyDialog({ apiKey, onDone }: RevokeProps) {
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function handleRevoke() {
    if (!apiKey) return;
    setBusy(true);
    setError(undefined);
    try {
      await hako.apiKeys.revoke(apiKey.id);
      onDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={apiKey !== undefined}
      onOpenChange={(open) => {
        if (!open) {
          setError(undefined);
          onDone(false);
        }
      }}
      title={`Revoke "${apiKey?.name ?? ""}"?`}
      description="Anything using it will stop working. This cannot be undone."
      actions={
        <>
          <Button onClick={() => onDone(false)}>Cancel</Button>
          <Button variant="danger" loading={busy} onClick={() => void handleRevoke()}>
            Revoke key
          </Button>
        </>
      }
    >
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
    </Dialog>
  );
}

export function SettingsPage() {
  const toast = useToast();
  const [state, setState] = useState<ApiKeysState>({ kind: "loading" });
  const hash = useLocation({ select: (location) => location.hash });
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState<ApiKeySummary>();

  const reload = useCallback(async (signal?: AbortSignal) => {
    try {
      setState({ kind: "ready", keys: await hako.apiKeys.list(signal) });
    } catch (err) {
      if (!signal?.aborted) setState({ kind: "error", message: errorMessage(err) });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void reload(controller.signal);
    return () => controller.abort();
  }, [reload]);

  useEffect(() => {
    if (hash === "account" || hash === "agents" || hash === "data")
      document.getElementById(hash)?.scrollIntoView();
  }, [hash]);

  async function setCanDelete(key: ApiKeySummary, canDelete: boolean) {
    try {
      await hako.apiKeys.update(key.id, { canDelete });
      toast.show({
        message: canDelete
          ? `${key.name} can delete items`
          : `${key.name} can no longer delete items`,
        tone: "success",
      });
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: "danger" });
    }
    await reload();
  }

  async function handleRevoked(revoked: boolean) {
    const name = revoking?.name;
    setRevoking(undefined);
    if (!revoked) return;
    toast.show({ message: `Revoked ${name}`, tone: "success" });
    await reload();
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-primary text-xl">Settings</h1>

      <AccountSection />

      <SettingsSection
        title="API keys"
        description="Let clients and agents use Hako. Each key has a level: reorganize includes add, which includes read."
      >
        <div className="flex justify-end py-2">
          <Button variant="primary" icon="plus" onClick={() => setCreating(true)}>
            Create key
          </Button>
        </div>
        {state.kind === "loading" && <Skeleton variant="row" count={2} />}
        {state.kind === "error" && (
          <p role="alert" className="text-danger text-sm">
            {state.message}
          </p>
        )}
        {state.kind === "ready" && state.keys.length === 0 && (
          <EmptyState
            icon="key"
            title="No API keys yet"
            description="Create one for the CLI, a script or an agent."
          />
        )}
        {state.kind === "ready" &&
          state.keys.map((key) => (
            <SettingsRow key={key.id} label={key.name} description={describeKey(key)}>
              {key.level === "reorganize" && (
                <span
                  title={canDeleteHelp}
                  className="flex items-center gap-2 text-secondary text-sm"
                >
                  Can delete
                  <Switch
                    aria-label={`${key.name} can delete`}
                    checked={key.canDelete}
                    onCheckedChange={(next) => void setCanDelete(key, next)}
                  />
                </span>
              )}
              <Button variant="danger" size="sm" onClick={() => setRevoking(key)}>
                Revoke
              </Button>
            </SettingsRow>
          ))}
      </SettingsSection>

      <AgentsSection />

      <SettingsSection title="Feeds">
        <FeedRefreshSetting />
        <FeedList />
      </SettingsSection>

      <SettingsSection id="data" title="Data">
        <TrashRetentionSetting />
        <OpmlSetting />
        <ImportSetting />
        <ExportSetting />
        <ArchiveFallbackSetting />
        <SettingsRow
          label="Background jobs"
          description="What the workers are doing, what failed and why. Kept for 7 days."
        >
          <Link to="/settings/jobs" search={{}} className={buttonClassName("secondary", "sm")}>
            View all jobs
          </Link>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="Connections">
        <ConnectExtension onCreated={() => reload()} />
      </SettingsSection>

      <CreateKeyDialog open={creating} onOpenChange={setCreating} onCreated={() => reload()} />
      <RevokeKeyDialog apiKey={revoking} onDone={(revoked) => void handleRevoked(revoked)} />
    </div>
  );
}
