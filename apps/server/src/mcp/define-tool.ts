import { AppError } from "@hako/core/errors";
import type { CallToolResult } from "@modelcontextprotocol/server";
import type { McpCall } from "../models/mcp-call.js";
import type { McpTool, McpToolDefinition } from "../models/mcp-tool.js";

export function defineTool<Input>(tool: McpToolDefinition<Input>): McpTool {
  const { name, title, description, input: inputSchema, annotations } = tool;
  return {
    level: tool.level,
    register(server, call) {
      server.registerTool(name, { title, description, inputSchema, annotations }, (input) =>
        answer(call, name, () => tool.run(call, input)),
      );
    },
  };
}

async function answer(
  { log }: McpCall,
  tool: string,
  run: () => string | Promise<string>,
): Promise<CallToolResult> {
  const start = performance.now();
  const durationMs = () => Math.round(performance.now() - start);
  try {
    const text = await run();
    log.info({ tool, durationMs: durationMs() }, "tool completed");
    return { content: [{ type: "text", text }] };
  } catch (err) {
    if (err instanceof AppError) {
      log.info({ tool, code: err.code, durationMs: durationMs() }, "tool rejected");
      return failure(`${err.code}: ${err.message}`);
    }
    log.error({ err, tool }, "unhandled tool error");
    return failure("internal_error: Something went wrong");
  }
}

function failure(text: string): CallToolResult {
  return { content: [{ type: "text", text }], isError: true };
}
