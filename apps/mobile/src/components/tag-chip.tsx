import { StyleSheet, Text, View } from "react-native";
import { useColors } from "../theme/use-colors.js";

type Props = { label: string; suggested?: boolean };

export function TagChip({ label, suggested }: Props) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.chip,
        { borderColor: colors["border-strong"] },
        suggested && { borderStyle: "dashed", borderColor: colors["border-control"] },
      ]}
    >
      <Text style={[styles.label, { color: colors["text-secondary"] }]}>#{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 6,
    paddingHorizontal: 6,
    height: 20,
    justifyContent: "center",
  },
  label: { fontSize: 12 },
});
