export const assetSources = ["fetched", "user"] as const;
export type AssetSource = (typeof assetSources)[number];
