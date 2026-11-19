import { isNotNull, isNull } from "drizzle-orm";
import { items } from "../schema/items.js";

// Every item query outside the trash repository starts from `liveItems`, so trashed rows never leak.
export const liveItems = isNull(items.deletedAt);
export const trashedItems = isNotNull(items.deletedAt);
