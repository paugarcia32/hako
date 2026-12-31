import type { SmartViewLayout } from "@hako/schemas";
import { useQuery } from "@tanstack/react-query";
import { resolveItemLayout } from "../lib/resolve-item-layout.js";
import { settingsQuery } from "./library-queries.js";

export function useItemLayout(chosen: SmartViewLayout | undefined): SmartViewLayout | undefined {
  return resolveItemLayout(chosen, useQuery(settingsQuery));
}
