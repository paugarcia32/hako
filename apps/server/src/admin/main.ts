import { AppError, ValidationError } from "@hako/core/errors";
import type { UserWithStats } from "@hako/db";
import { ConfigError, loadConfig } from "../config.js";
import { createContainer } from "../container.js";
import { createLogger } from "../logger.js";
import type { AccountAdmin } from "../models/account-admin.js";
import type { AdminCommand } from "../models/admin-command.js";
import { createAccountAdmin } from "./account-admin.js";
import { generatePassword } from "./generate-password.js";
import { parseCommand, usage } from "./parse-command.js";
import { isInteractive, readHidden, readLine, write, writeError } from "./terminal.js";

const exitCode = { ok: 0, failed: 1, usage: 2, cancelled: 130 } as const;

async function askNewPassword(): Promise<string | undefined> {
  if (!isInteractive()) return readLine();
  for (let attempt = 0; attempt < 3; attempt++) {
    const first = await readHidden("New password: ");
    if (first === undefined) return undefined;
    const second = await readHidden("Repeat password: ");
    if (second === undefined) return undefined;
    if (first === second) return first;
    writeError("The passwords don't match. Try again.");
  }
  throw new ValidationError("password_mismatch", "The passwords didn't match.");
}

function describeUser(user: UserWithStats): string {
  const flags = [user.role === "admin" ? "admin" : "", user.banned ? "banned" : ""].filter(Boolean);
  const items = `${user.itemCount} item${user.itemCount === 1 ? "" : "s"}`;
  return `  ${user.email}  ${[...flags, items].join(", ")}`;
}

async function run(command: AdminCommand, admin: AccountAdmin): Promise<number> {
  switch (command.kind) {
    case "help":
    case "list-users": {
      const users = admin.listUsers();
      if (users.length === 0) write("No account yet. Open Hako in the browser to create it.");
      else for (const line of ["Users:", ...users.map(describeUser)]) write(line);
      if (command.kind === "help") {
        write("");
        write(usage);
      }
      return exitCode.ok;
    }
    case "reset-password": {
      const user = admin.resolve(command.email);
      const password = command.generate ? generatePassword() : await askNewPassword();
      if (password === undefined) {
        writeError("Cancelled. Nothing changed.");
        return exitCode.cancelled;
      }
      await admin.resetPassword(user, password);
      if (command.generate) write(`New password: ${password}`);
      write(`Password of ${user.email} reset. Their sessions were signed out.`);
      write("API keys still work; revoke them in Settings → API keys if needed.");
      return exitCode.ok;
    }
    case "set-role": {
      const user = admin.setRole(admin.resolve(command.email), command.role);
      write(`${user.email} is now ${user.role === "admin" ? "an admin" : "a user"}.`);
      return exitCode.ok;
    }
    case "change-email": {
      const user = await admin.changeEmail(admin.resolve(command.email), command.newEmail);
      write(`Email changed to ${user.email}. Signed-in sessions stay signed in.`);
      return exitCode.ok;
    }
  }
}

async function main(): Promise<number> {
  let command: AdminCommand;
  try {
    command = parseCommand(process.argv.slice(2));
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
    writeError(err.message);
    writeError("");
    writeError(usage);
    return exitCode.usage;
  }

  let config: ReturnType<typeof loadConfig>;
  try {
    config = loadConfig();
  } catch (err) {
    if (!(err instanceof ConfigError)) throw err;
    writeError(err.message);
    return exitCode.failed;
  }

  const log = createLogger({ ...config, logLevel: "warn" });
  const container = createContainer({ config, log });
  try {
    const admin = createAccountAdmin({ auth: container.auth, users: container.users });
    return await run(command, admin);
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
    writeError(err.message);
    return exitCode.failed;
  } finally {
    await container.close();
  }
}

main().then(
  (code) => process.exit(code),
  (err: unknown) => {
    writeError(err instanceof Error ? (err.stack ?? err.message) : String(err));
    process.exit(exitCode.failed);
  },
);
