export const smartViewLayouts = ["list", "board"] as const;
export type SmartViewLayout = (typeof smartViewLayouts)[number];
