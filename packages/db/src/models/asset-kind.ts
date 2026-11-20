export const assetKinds = ["image"] as const;
export type AssetKind = (typeof assetKinds)[number];
