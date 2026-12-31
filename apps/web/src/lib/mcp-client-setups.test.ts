import { describe, expect, it } from "vitest";
import { keyPlaceholder, mcpClientSetups } from "./mcp-client-setups.js";

const origin = "http://192.168.1.10:3000";

function fields(client: string, key?: string) {
  const setup = mcpClientSetups(origin, key).find(({ value }) => value === client);
  return setup?.fields.map(({ value }) => value) ?? [];
}

describe("mcpClientSetups", () => {
  it("gives the Claude Code command for this Hako and key", () => {
    expect(fields("claude-code", "hako_abc")).toEqual([
      'claude mcp add --transport http hako http://192.168.1.10:3000/mcp --header "Authorization: Bearer hako_abc"',
    ]);
  });

  it("gives Codex its config.toml entry", () => {
    expect(fields("codex", "hako_abc")).toEqual([
      [
        "[mcp_servers.hako]",
        'url = "http://192.168.1.10:3000/mcp"',
        'http_headers = { Authorization = "Bearer hako_abc" }',
      ].join("\n"),
    ]);
  });

  it("gives other agents the address and the header", () => {
    expect(fields("other", "hako_abc")).toEqual([`${origin}/mcp`, "Bearer hako_abc"]);
  });

  it("leaves a placeholder without a key", () => {
    for (const client of ["claude-code", "codex", "other"]) {
      expect(fields(client).join()).toContain(`Bearer ${keyPlaceholder}`);
    }
  });
});
