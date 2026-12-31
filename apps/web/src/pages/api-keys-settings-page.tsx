import type { ApiKeySummary, CreatedApiKey } from "@hako/schemas";
import { Button, EmptyState, Skeleton, Tabs, TabsPanel, useToast } from "@hako/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ApiKeyTable } from "../components/settings/api-key-table.js";
import { ConnectAgent } from "../components/settings/connect-agent.js";
import { CreateKeyDialog } from "../components/settings/create-key-dialog.js";
import { NewKeyCard } from "../components/settings/new-key-card.js";
import { PermissionLevels } from "../components/settings/permission-levels.js";
import { RevokeKeyDialog } from "../components/settings/revoke-key-dialog.js";
import { SettingsPageHeader } from "../components/settings/settings-page-header.js";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { agentsQuery } from "../queries/agent-queries.js";
import { apiKeysQuery, invalidateApiKeys } from "../queries/api-key-queries.js";

export function ApiKeysSettingsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const keys = useQuery(apiKeysQuery);
  const agents = useQuery(agentsQuery);
  const [tab, setTab] = useState("active");
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<CreatedApiKey>();
  const [revoking, setRevoking] = useState<ApiKeySummary>();

  const activeKeys = keys.data?.filter((key) => !key.revokedAt) ?? [];
  const revokedKeys = (keys.data?.filter((key) => key.revokedAt) ?? []).sort((a, b) =>
    (b.revokedAt ?? "").localeCompare(a.revokedAt ?? ""),
  );
  const recentActions = new Map(
    agents.data?.agents.map((agent) => [agent.id, agent.recentActions]),
  );

  const reload = () => invalidateApiKeys(queryClient).then(() => undefined);

  async function handleCreated(key: CreatedApiKey) {
    setCreated(key);
    setTab("active");
    await reload();
  }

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
    const key = revoking;
    setRevoking(undefined);
    if (!revoked || !key) return;
    if (created?.id === key.id) setCreated(undefined);
    toast.show({ message: `Revoked ${key.name}`, tone: "success" });
    await reload();
  }

  return (
    <>
      <SettingsPageHeader
        title="API keys"
        description={
          <>
            Keys let agents and scripts use Hako. Each key has one permission level, and everything
            it does shows up in{" "}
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
      {keys.isPending && <Skeleton variant="row" count={3} />}
      {keys.isError && (
        <p role="alert" className="text-danger text-sm">
          {errorMessage(keys.error)}
        </p>
      )}
      {keys.data && (
        <>
          <Tabs
            label="API keys"
            value={tab}
            onValueChange={setTab}
            tabs={[
              { value: "active", label: "Active", count: activeKeys.length },
              { value: "revoked", label: "Revoked", count: revokedKeys.length },
            ]}
          >
            <TabsPanel value="active" className="flex flex-col gap-6">
              {created && <NewKeyCard created={created} onDismiss={() => setCreated(undefined)} />}
              {activeKeys.length === 0 ? (
                <EmptyState
                  icon="key"
                  title="No API keys yet"
                  description="Create one for a script or an agent."
                />
              ) : (
                <ApiKeyTable
                  label="Active API keys"
                  keys={activeKeys}
                  recentActions={recentActions}
                  onCanDeleteChange={(key, next) => void setCanDelete(key, next)}
                  onRevoke={setRevoking}
                />
              )}
            </TabsPanel>
            <TabsPanel value="revoked">
              {revokedKeys.length === 0 ? (
                <EmptyState icon="key" title="No revoked keys" />
              ) : (
                <ApiKeyTable
                  label="Revoked API keys"
                  keys={revokedKeys}
                  revoked
                  recentActions={recentActions}
                />
              )}
            </TabsPanel>
          </Tabs>
          <ConnectAgent newKey={created?.key} />
          <PermissionLevels activeKeys={activeKeys} />
        </>
      )}
      <CreateKeyDialog
        open={creating}
        onOpenChange={setCreating}
        onCreated={(key) => void handleCreated(key)}
      />
      <RevokeKeyDialog apiKey={revoking} onDone={(revoked) => void handleRevoked(revoked)} />
    </>
  );
}
