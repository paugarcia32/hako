import type { McpClientSetup } from "../models/mcp-client-setup.js";

export const keyPlaceholder = "YOUR_API_KEY";

export function mcpClientSetups(origin: string, key = keyPlaceholder): McpClientSetup[] {
  const url = `${origin}/mcp`;
  const authorization = `Bearer ${key}`;
  return [
    {
      value: "claude-code",
      label: "Claude Code",
      fields: [
        {
          label: "Terminal command",
          value: `claude mcp add --transport http hako ${url} --header "Authorization: ${authorization}"`,
        },
      ],
    },
    {
      value: "codex",
      label: "Codex",
      fields: [
        {
          label: "Entry for ~/.codex/config.toml",
          value: `[mcp_servers.hako]\nurl = "${url}"\nhttp_headers = { Authorization = "${authorization}" }`,
        },
      ],
    },
    {
      value: "other",
      label: "Other",
      fields: [
        { label: "Server URL (Streamable HTTP)", value: url },
        { label: "Authorization header", value: authorization },
      ],
    },
  ];
}
