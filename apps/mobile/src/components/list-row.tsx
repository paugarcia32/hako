import type { IconName } from "@hako/ui/native";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "../theme/use-colors.js";
import { Icon } from "./icon.js";

type Props = { icon: IconName; label: string; detail?: string; onPress: () => void };

export function ListRow({ icon, label, detail, onPress }: Props) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      android_ripple={{ color: colors["bg-hover"] }}
      style={({ pressed }) => [
        styles.row,
        pressed && Platform.OS === "ios" && { backgroundColor: colors["bg-hover"] },
      ]}
    >
      <Icon name={icon} size={22} color={colors["text-secondary"]} />
      <Text style={[styles.label, { color: colors["text-primary"] }]}>{label}</Text>
      {detail !== undefined && (
        <Text style={[styles.detail, { color: colors["text-tertiary"] }]}>{detail}</Text>
      )}
      {Platform.OS === "ios" && <Icon name="chevronRight" size={16} color={colors["text-faint"]} />}
    </Pressable>
  );
}

export function SectionTitle({ title }: { title: string }) {
  const colors = useColors();
  const android = Platform.OS === "android";
  return (
    <View style={styles.section}>
      <Text
        style={
          android
            ? [styles.androidSection, { color: colors.accent }]
            : [styles.iosSection, { color: colors["text-tertiary"] }]
        }
      >
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    minHeight: 56,
    paddingHorizontal: 16,
  },
  label: { flex: 1, fontSize: 16 },
  detail: { fontSize: 15 },
  section: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 4 },
  androidSection: { fontSize: 14, fontWeight: "600" },
  iosSection: { fontSize: 13, fontWeight: "500", textTransform: "uppercase", letterSpacing: 0.4 },
});
