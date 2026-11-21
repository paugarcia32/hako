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

describe("usersRepository.findOwner", () => {
  it("returns undefined before setup", () => {
    const { db } = createTestDb();
    expect(createUsersRepository(db).findOwner()).toBeUndefined();
  });

  it("returns the account id and email", () => {
    const { db } = createTestDb();
    insertTestUser(db, "me@example.com");

    expect(createUsersRepository(db).findOwner()).toEqual({
      id: "user-me@example.com",
      email: "me@example.com",
    });
  });
});
