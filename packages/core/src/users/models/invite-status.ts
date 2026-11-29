export const inviteStatuses = ["pending", "used", "expired"] as const;
export type InviteStatus = (typeof inviteStatuses)[number];
