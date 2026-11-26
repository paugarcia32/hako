import type { ApiKeySummary } from "@hako/schemas";
import { Button, EmptyState, SettingsRow, Skeleton, Switch, useToast } from "@hako/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { CreateKeyDialog } from "../components/settings/create-key-dialog.js";
import { RevokeKeyDialog } from "../components/settings/revoke-key-dialog.js";
import { SettingsPageHeader } from "../components/settings/settings-page-header.js";
import { canDeleteHelp, levelDescriptions } from "../lib/access-level-labels.js";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { apiKeysQuery, invalidateApiKeys } from "../queries/api-key-queries.js";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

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

export function ApiKeysSettingsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const keys = useQuery(apiKeysQuery);
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState<ApiKeySummary>();

  const reload = () => invalidateApiKeys(queryClient).then(() => undefined);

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
    <>
      <SettingsPageHeader
        title="API keys"
        description={
          <>
            Keys let agents and scripts use Hako through MCP or the CLI. Each key has one permission
            level, and everything it does shows up in{" "}
            <Link to="/settings/agent-activity" className="text-primary">
              Agent activity
            </Link>
            .
          </>
        }
        actions={
          <Button variant="primary" icon="plus" onClick={() => setCreating(true)}>
            Create key
          </Button>
        }
      />
      <div className="flex flex-col">
        {keys.isPending && <Skeleton variant="row" count={2} />}
        {keys.isError && (
          <p role="alert" className="text-danger text-sm">
            {errorMessage(keys.error)}
          </p>
        )}
        {keys.data?.length === 0 && (
          <EmptyState
            icon="key"
            title="No API keys yet"
            description="Create one for the CLI, a script or an agent."
          />
        )}
        {keys.data?.map((key) => (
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
      </div>
      <CreateKeyDialog open={creating} onOpenChange={setCreating} onCreated={reload} />
      <RevokeKeyDialog apiKey={revoking} onDone={(revoked) => void handleRevoked(revoked)} />
    </>
  );
}
