import type { AccessLevel } from "@hako/schemas";
import type {
  McpServer,
  StandardSchemaWithJSON,
  ToolAnnotations,
} from "@modelcontextprotocol/server";
import type { McpCall } from "./mcp-call.js";

export type McpToolDefinition<Input> = {
  name: string;
  level: AccessLevel;
  title: string;
  description: string;
  input: StandardSchemaWithJSON<unknown, Input>;
  annotations: ToolAnnotations;
  run(call: McpCall, input: Input): string | Promise<string>;
};

export type McpTool = {
  level: AccessLevel;
  register(server: McpServer, call: McpCall): void;
};
