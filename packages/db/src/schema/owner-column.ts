import { text } from "drizzle-orm/sqlite-core";
import { user } from "./auth.js";

export const ownerColumn = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });
