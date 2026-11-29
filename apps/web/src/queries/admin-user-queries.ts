import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { hako } from "../lib/hako-client.js";

export const adminUsersQuery = queryOptions({
  queryKey: ["admin", "users"],
  queryFn: ({ signal }) => hako.admin.users.list(signal),
});

export function invalidateAdminUsers(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: adminUsersQuery.queryKey });
}

export const adminInvitesQuery = queryOptions({
  queryKey: ["admin", "invites"],
  queryFn: ({ signal }) => hako.admin.invites.list(signal),
});

export function invalidateAdminInvites(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: adminInvitesQuery.queryKey });
}
