export const titleSources = ["default", "extracted", "user"] as const;
export type TitleSource = (typeof titleSources)[number];
