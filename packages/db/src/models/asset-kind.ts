export const assetKinds = ["image", "file"] as const;
export type AssetKind = (typeof assetKinds)[number];
