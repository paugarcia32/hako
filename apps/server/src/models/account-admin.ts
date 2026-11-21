import type { Owner } from "@hako/db";

export type AccountAdmin = {
  owner(): Owner | undefined;
  requireOwner(): Owner;
  resetPassword(password: string): Promise<Owner>;
  changeEmail(email: string): Promise<Owner>;
};
