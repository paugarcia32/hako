import type { IconName } from "@hako/ui/native";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "../theme/use-colors.js";
import { Icon } from "./icon.js";

type Props = { icon: IconName; title: string; description?: string };

export function EmptyState({ icon, title, description }: Props) {
  const colors = useColors();
  return (
    <View style={styles.box}>
      <Icon name={icon} size={28} color={colors["text-faint"]} />
      <Text style={[styles.title, { color: colors["text-primary"] }]}>{title}</Text>
      {description && (
        <Text style={[styles.description, { color: colors["text-tertiary"] }]}>{description}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: "center", gap: 8, paddingVertical: 48, paddingHorizontal: 32 },
  title: { fontSize: 17, fontWeight: "600", textAlign: "center" },
  description: { fontSize: 15, lineHeight: 21, textAlign: "center" },
});
