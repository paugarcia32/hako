// Only read by the Better Auth CLI (`pnpm --filter @hako/server auth:schema`) to generate the Drizzle schema.
import { createSetupService } from "@hako/core/setup";
import { createUsersRepository, openDb } from "@hako/db";
import { pino } from "pino";
import { createAuth } from "./src/auth/create-auth.js";

const db = openDb(":memory:");

export const auth = createAuth({
  config: { baseUrl: "http://localhost:3000", env: "development", signups: "closed" },
  db,
  log: pino({ enabled: false }),
  secret: "better-auth-cli-schema-generation-only",
  setup: createSetupService({ users: createUsersRepository(db) }),
  onUserCreated() {},
});
