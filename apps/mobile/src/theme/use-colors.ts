import { nativeColors } from "@hako/ui/native";
import { useColorScheme } from "react-native";
import type { ThemeColors } from "../models/theme-colors.js";

export function useColors(): ThemeColors {
  return nativeColors[useColorScheme() === "dark" ? "dark" : "light"];
}
