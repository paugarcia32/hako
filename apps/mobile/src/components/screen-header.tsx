import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../theme/use-colors.js";
import { Icon } from "./icon.js";

type Props = { title: string; subtitle?: string; searchLabel?: string; actions?: ReactNode };

// iOS: a large title under the actions. Android: a Material search bar that opens Search, with the
// account button at its end, and the title below it.
export function ScreenHeader({ title, subtitle, searchLabel, actions }: Props) {
  const colors = useColors();
  const router = useRouter();
  const { top } = useSafeAreaInsets();

  if (Platform.OS === "android") {
    return (
      <View style={{ paddingTop: top + 8 }}>
        <View style={styles.androidBarRow}>
          <Pressable
            onPress={() => router.push("/search")}
            accessibilityRole="search"
            style={[styles.searchBar, { backgroundColor: colors["bg-hover"] }]}
          >
            <Icon name="search" size={22} color={colors["text-secondary"]} />
            <Text style={[styles.searchText, { color: colors["text-tertiary"] }]}>
              {searchLabel ?? "Search everything"}
            </Text>
            {actions}
            <Pressable
              onPress={() => router.push("/settings")}
              accessibilityRole="button"
              accessibilityLabel="Settings"
              style={[styles.avatar, { backgroundColor: colors["text-primary"] }]}
            >
              <Icon name="user" size={16} color={colors["bg-surface"]} />
            </Pressable>
          </Pressable>
        </View>
        <Text style={[styles.androidTitle, { color: colors["text-primary"] }]}>{title}</Text>
      </View>
    );
  }

  // iOS scroll views already inset their content below the status bar.
  return (
    <View style={{ paddingTop: 8 }}>
      <View style={styles.iosActions}>{actions}</View>
      <View style={styles.iosTitleBlock}>
        <Text
          style={[styles.iosTitle, { color: colors["text-primary"] }]}
          accessibilityRole="header"
        >
          {title}
        </Text>
        {subtitle && (
          <Text style={[styles.subtitle, { color: colors["text-tertiary"] }]}>{subtitle}</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  androidBarRow: { paddingHorizontal: 16, paddingBottom: 4 },
  searchBar: {
    height: 56,
    borderRadius: 28,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 16,
    paddingRight: 12,
    gap: 12,
  },
  searchText: { flex: 1, fontSize: 16 },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  androidTitle: { fontSize: 22, fontWeight: "500", paddingHorizontal: 16, paddingTop: 12 },
  iosActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    paddingHorizontal: 16,
    minHeight: 44,
  },
  iosTitleBlock: { paddingHorizontal: 16, paddingTop: 6 },
  iosTitle: { fontSize: 32, lineHeight: 40, fontWeight: "700", letterSpacing: -0.4 },
  subtitle: { fontSize: 14 },
});
