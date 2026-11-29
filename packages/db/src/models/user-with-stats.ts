import type { UserRecord } from "./user-record.js";

export type UserWithStats = UserRecord & {
  itemCount: number;
  // The latest activity of any of the user's sessions.
  lastActiveAt?: Date;
};
