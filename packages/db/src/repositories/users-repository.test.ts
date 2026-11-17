import { describe, expect, it } from "vitest";
import { createTestDb, insertTestUser } from "../testing/index.js";
import { createUsersRepository } from "./users-repository.js";

describe("usersRepository.count", () => {
  it("counts the users", () => {
    const { db } = createTestDb();
    const users = createUsersRepository(db);
    expect(users.count()).toBe(0);

    insertTestUser(db);

    expect(users.count()).toBe(1);
  });
});
