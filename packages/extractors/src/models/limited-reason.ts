export const limitedReasons = ["generic_page", "login_wall", "challenge_page"] as const;
export type LimitedReason = (typeof limitedReasons)[number];
