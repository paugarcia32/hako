import { createUsersRepository } from "@hako/db";
import { createTestDb, insertTestUser } from "@hako/db/testing";
import { describe, expect, it } from "vitest";
import { createSetupService } from "./setup-service.js";

describe("setupService.needsSetup", () => {
  it("is true while no user exists", () => {
    const { db } = createTestDb();
    const setup = createSetupService({ users: createUsersRepository(db) });

    expect(setup.needsSetup()).toBe(true);
  });

  it("is false once the user exists", () => {
    const { db } = createTestDb();
    insertTestUser(db);
    const setup = createSetupService({ users: createUsersRepository(db) });

    expect(setup.needsSetup()).toBe(false);
  });
});
