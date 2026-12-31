import * as Haptics from "expo-haptics";
import type { ReactNode } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import { useColors } from "../theme/use-colors.js";
import { Icon } from "./icon.js";

type Props = { label: string; onSwipe: () => void; children: ReactNode };

// Android swipes the row right, like Gmail; iOS swipes it left, like Mail.
const fromLeft = Platform.OS === "android";

export function SwipeToArchive({ label, onSwipe, children }: Props) {
  const colors = useColors();
  const action = () => (
    <View
      style={[
        styles.action,
        { backgroundColor: colors.accent, justifyContent: fromLeft ? "flex-start" : "flex-end" },
      ]}
    >
      <Icon name="archive" size={20} color={colors["on-accent"]} />
      <Text style={[styles.label, { color: colors["on-accent"] }]}>{label}</Text>
    </View>
  );

  return (
    <ReanimatedSwipeable
      friction={1.5}
      overshootFriction={8}
      {...(fromLeft
        ? { leftThreshold: 96, renderLeftActions: action }
        : { rightThreshold: 96, renderRightActions: action })}
      onSwipeableOpen={() => {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onSwipe();
      }}
    >
      {children}
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  action: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 24 },
  label: { fontSize: 14, fontWeight: "600" },
});
