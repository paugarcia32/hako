import type { IconName } from "@hako/ui/native";
import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import { Pressable, StyleSheet, View } from "react-native";
import { useColors } from "../theme/use-colors.js";
import { Icon } from "./icon.js";

type Props = { icon: IconName; label: string; onPress: () => void; prominent?: boolean };

// The 44 pt round buttons that float over iOS screens: Liquid Glass where the system has it.
export function RoundButton({ icon, label, onPress, prominent }: Props) {
  const colors = useColors();
  const foreground = prominent ? colors["on-accent"] : colors["text-primary"];
  const content = <Icon name={icon} size={22} color={foreground} />;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      {prominent ? (
        <View style={[styles.button, { backgroundColor: colors.accent }]}>{content}</View>
      ) : isLiquidGlassAvailable() ? (
        <GlassView isInteractive style={styles.button}>
          {content}
        </GlassView>
      ) : (
        <View style={[styles.button, { backgroundColor: colors["bg-hover"] }]}>{content}</View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
});
