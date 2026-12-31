import { formatCount } from "@hako/ui/format";
import { Platform, Pressable, ScrollView, StyleSheet, Text } from "react-native";
import type { ChipOption } from "../models/chip-option.js";
import { useColors } from "../theme/use-colors.js";
import { Icon } from "./icon.js";

type Props<Value extends string> = {
  options: ChipOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
};

const android = Platform.OS === "android";

// iOS: filled pills; Android: Material 3 filter chips with a check on the selected one.
export function FilterChips<Value extends string>({ options, value, onChange }: Props<Value>) {
  const colors = useColors();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityRole="tablist"
    >
      {options.map((option) => {
        const selected = option.value === value;
        const background = android
          ? selected
            ? colors["accent-soft"]
            : "transparent"
          : selected
            ? colors["text-primary"]
            : colors["bg-hover"];
        const foreground = android
          ? selected
            ? colors["text-primary"]
            : colors["text-secondary"]
          : selected
            ? colors["bg-surface"]
            : colors["text-primary"];
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[
              android ? styles.androidChip : styles.iosChip,
              { backgroundColor: background },
              android && !selected && { borderColor: colors["border-control"], borderWidth: 1 },
            ]}
          >
            {android && selected && <Icon name="check" size={16} color={foreground} />}
            <Text style={[styles.label, { color: foreground }]}>{option.label}</Text>
            {option.count !== undefined && (
              <Text style={[styles.label, { color: foreground, opacity: 0.7 }]}>
                {formatCount(option.count)}
              </Text>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  iosChip: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  androidChip: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  label: { fontSize: 14, fontWeight: "500" },
});
