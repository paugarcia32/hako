import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { onTestFinished } from "vitest";
import type { HakoApp } from "../models/app-env.js";
import { testBaseUrl } from "./auth-helpers.js";

export async function mcpClient(app: HakoApp, key: string, mode: "auto" | "legacy" = "auto") {
  const client = new Client({ name: "test", version: "1" }, { versionNegotiation: { mode } });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(`${testBaseUrl}/mcp`), {
      fetch: async (url, init) => app.request(new Request(url, init)),
      requestInit: { headers: { Authorization: `Bearer ${key}` } },
    }),
  );
  onTestFinished(() => client.close());

  async function call(name: string, args: Record<string, unknown> = {}) {
    const result = await client.callTool({ name, arguments: args });
    const text = result.content.map((part) => (part.type === "text" ? part.text : "")).join("");
    return { text, isError: result.isError ?? false };
  }

  return { client, call };
}
