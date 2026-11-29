import type { Owner } from "./owner.js";

export type UsersRepository = {
  count(): number;
  listIds(): string[];
  findOwner(): Owner | undefined;
  replacePassword(userId: string, passwordHash: string, now: Date): void;
};
