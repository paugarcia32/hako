import type { Owner } from "./owner.js";

export type UsersRepository = {
  count(): number;
  findOwner(): Owner | undefined;
};
