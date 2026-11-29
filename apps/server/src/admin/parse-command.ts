import { parseArgs } from "node:util";
import { ValidationError } from "@hako/core/errors";
import { UserRole } from "@hako/schemas";
import type { AdminCommand } from "../models/admin-command.js";

export const usage = `Usage: hako-admin <command>

Commands:
  list-users                            List the users, their role and whether they are banned.
  reset-password [<email>] [--generate] Set a user's password and sign out their sessions.
                                        Asks for it, reads it from stdin, or creates one with --generate.
  set-role <email> admin|user           Make a user an admin, or a plain user again.
  change-email [<email>] <new email>    Change the email a user signs in with.
  help                                  Show the users and this help.

<email> can be left out while Hako has a single user.`;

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
  if (values.generate && name !== "reset-password") {
    throw usageError("--generate is only for reset-password");
  }

  if (values.help || name === undefined || name === "help") {
    if (rest.length > 0) throw usageError("help takes no arguments");
    return { kind: "help" };
  }
  if (name === "list-users") {
    if (rest.length > 0) throw usageError("list-users takes no arguments");
    return { kind: "list-users" };
  }
  if (name === "reset-password") {
    const [email, ...extra] = rest;
    if (extra.length > 0) throw usageError("reset-password takes at most one email");
    const generate = values.generate ?? false;
    return email === undefined
      ? { kind: "reset-password", generate }
      : { kind: "reset-password", email, generate };
  }
  if (name === "set-role") {
    const [email, role, ...extra] = rest;
    const parsedRole = UserRole.safeParse(role);
    if (email === undefined || !parsedRole.success || extra.length > 0) {
      throw usageError("set-role takes an email and admin or user");
    }
    return { kind: "set-role", email, role: parsedRole.data };
  }
  if (name === "change-email") {
    const [first, second, ...extra] = rest;
    if (first === undefined || extra.length > 0) {
      throw usageError("change-email takes the new email, after the current one if needed");
    }
    return second === undefined
      ? { kind: "change-email", newEmail: first }
      : { kind: "change-email", email: first, newEmail: second };
  }
  throw usageError(`Unknown command: ${name}`);
}
