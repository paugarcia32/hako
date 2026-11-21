import { parseArgs } from "node:util";
import { ValidationError } from "@hako/core/errors";
import type { AdminCommand } from "../models/admin-command.js";

export const usage = `Usage: hako-admin <command>

Commands:
  reset-password [--generate]   Set a new password and sign out every session.
                                Asks for it, reads it from stdin, or creates one with --generate.
  change-email <email>          Change the email you sign in with.
  help                          Show the account email and this help.`;

const options = { generate: { type: "boolean" }, help: { type: "boolean", short: "h" } } as const;

function parse(args: string[]) {
  return parseArgs({ args, allowPositionals: true, options });
}

function usageError(message: string, cause?: unknown) {
  return new ValidationError("usage", message, undefined, { cause });
}

export function parseCommand(args: string[]): AdminCommand {
  let parsed: ReturnType<typeof parse>;
  try {
    parsed = parse(args);
  } catch (err) {
    throw usageError(err instanceof Error ? err.message : "Invalid arguments", err);
  }
  const { positionals, values } = parsed;
  const [name, ...rest] = positionals;

  if (values.help || name === undefined || name === "help") {
    if (rest.length > 0) throw usageError("help takes no arguments");
    return { kind: "help" };
  }
  if (name === "reset-password") {
    if (rest.length > 0) throw usageError("reset-password takes no arguments");
    return { kind: "reset-password", generate: values.generate ?? false };
  }
  if (name === "change-email") {
    const [email, ...extra] = rest;
    if (email === undefined || extra.length > 0) throw usageError("change-email takes one email");
    if (values.generate) throw usageError("--generate is only for reset-password");
    return { kind: "change-email", email };
  }
  throw usageError(`Unknown command: ${name}`);
}
