import type { Owner } from "./owner.js";

export type UsersRepository = {
  count(): number;
  findOwner(): Owner | undefined;
  // Sets the hash and signs out every session in one transaction, so an old session never
  // outlives the password it was opened with.
  replacePassword(userId: string, passwordHash: string, now: Date): void;
};
