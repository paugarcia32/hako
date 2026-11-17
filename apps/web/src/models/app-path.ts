export const appPaths = ["/", "/settings"] as const;
export type AppPath = (typeof appPaths)[number];
