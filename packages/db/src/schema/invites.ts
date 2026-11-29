import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { userRoles } from "../models/user-role.js";
import { user } from "./auth.js";
import { oneOf } from "./one-of.js";

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });

export const invites = sqliteTable(
  "invites",
  {
    id: text("id").primaryKey(),
    // SHA-256 of the token in the link; the token itself is shown once and never stored.
    tokenHash: text("token_hash").notNull().unique(),
    role: text("role", { enum: userRoles }).notNull(),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    usedAt: timestamp("used_at"),
    usedBy: text("used_by").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [
    index("invites_created_by_idx").on(t.createdBy),
    index("invites_used_by_idx").on(t.usedBy),
    check("invites_role_check", oneOf(t.role, userRoles)),
    // One way only: deleting the user who accepted sets `used_by` to null.
    check("invites_used_check", sql`${t.usedBy} IS NULL OR ${t.usedAt} IS NOT NULL`),
  ],
);
