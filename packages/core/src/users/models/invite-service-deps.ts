import type { InvitesRepository, UsersRepository } from "@hako/db";

export type InviteServiceDeps = {
  invites: InvitesRepository;
  users: UsersRepository;
  hashPassword(password: string): Promise<string>;
  // Sets up a new library: default views, scheduled jobs.
  onUserCreated(userId: string): void;
  now(): Date;
  newId(): string;
};
