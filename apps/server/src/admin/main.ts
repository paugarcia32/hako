import { AppError, ValidationError } from "@hako/core/errors";
import { createUsersRepository } from "@hako/db";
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

async function run(command: AdminCommand, admin: AccountAdmin): Promise<number> {
  switch (command.kind) {
    case "help": {
      const owner = admin.owner();
      write(
        owner
          ? `Account: ${owner.email}`
          : "No account yet. Open Hako in the browser to create it.",
      );
      write("");
      write(usage);
      return exitCode.ok;
    }
    case "reset-password": {
      admin.requireOwner();
      const password = command.generate ? generatePassword() : await askNewPassword();
      if (password === undefined) {
        writeError("Cancelled. Nothing changed.");
        return exitCode.cancelled;
      }
      await admin.resetPassword(password);
      if (command.generate) write(`New password: ${password}`);
      write("Password reset. Every session was signed out.");
      write("API keys still work; revoke them in Settings → API keys if needed.");
      return exitCode.ok;
    }
    case "change-email": {
      const owner = await admin.changeEmail(command.email);
      write(`Email changed to ${owner.email}. Signed-in sessions stay signed in.`);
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

  // The operator reads the result on the terminal; only problems go to the log.
  const log = createLogger({ ...config, logLevel: "warn" });
  const container = createContainer({ config, log });
  try {
    const admin = createAccountAdmin({
      auth: container.auth,
      users: createUsersRepository(container.db),
    });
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
