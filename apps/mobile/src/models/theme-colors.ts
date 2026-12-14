import type { nativeColors } from "@hako/ui/native";

export type ThemeColors = (typeof nativeColors)[keyof typeof nativeColors];
