import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const floatingBarHeight = 64;
export const floatingBarGap = 16;

// Room to leave under scrolling content so the floating Android bar doesn't hide its end. The
// iOS system tab bar insets scroll views itself.
export function useTabBarSpace(): number {
  const { bottom } = useSafeAreaInsets();
  return Platform.OS === "android" ? floatingBarHeight + floatingBarGap * 2 + bottom : 0;
}
