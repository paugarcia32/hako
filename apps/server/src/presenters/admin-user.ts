import type { UserWithStats } from "@hako/db";
import type { AdminUser } from "@hako/schemas";

export function toAdminUser(user: UserWithStats): AdminUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    banned: user.banned,
    itemCount: user.itemCount,
    createdAt: user.createdAt.toISOString(),
    ...(user.lastActiveAt && { lastActiveAt: user.lastActiveAt.toISOString() }),
  };
}
