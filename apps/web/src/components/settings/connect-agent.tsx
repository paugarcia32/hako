import { SegmentedControl, SettingsSection } from "@hako/ui";
import { useState } from "react";
import { keyPlaceholder, mcpClientSetups } from "../../lib/mcp-client-setups.js";
import { CopyField } from "./copy-field.js";

type Props = { newKey?: string | undefined };

export function ConnectAgent({ newKey }: Props) {
  const [client, setClient] = useState("claude-code");
  const setups = mcpClientSetups(window.location.origin, newKey);
  const setup = setups.find(({ value }) => value === client);

  return (
    <SettingsSection
      title="Connect an agent (MCP)"
      description={
        newKey ? (
          "Agents that speak MCP can search and read your library. The key you just created is already filled in."
        ) : (
          <>
            Agents that speak MCP can search and read your library. Create a key for each one and
            put it in place of <code className="font-mono text-mono-xs">{keyPlaceholder}</code>.
          </>
        )
      }
    >
      <div className="flex flex-col gap-4 pt-2">
        <SegmentedControl
          label="Agent"
          size="sm"
          value={client}
          onValueChange={setClient}
          options={setups.map(({ value, label }) => ({ value, label }))}
          className="self-start"
        />
        {setup?.fields.map((field) => (
          <CopyField key={field.label} {...field} />
        ))}
        <p className="text-tertiary text-xs">
          Start with a Read key: a saved page may contain text that tries to give your agent orders.
        </p>
      </div>
    </SettingsSection>
  );
}
