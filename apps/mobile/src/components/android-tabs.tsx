import { Tabs, useRouter } from "expo-router";
import type { BottomTabBarProps } from "expo-router/tabs";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { TabEntry } from "../models/tab-entry.js";
import { useColors } from "../theme/use-colors.js";
import { floatingBarGap, floatingBarHeight } from "../theme/use-tab-bar-space.js";
import { Icon } from "./icon.js";

const tabs: TabEntry[] = [
  { name: "index", label: "Inbox", icon: "inbox" },
  { name: "projects", label: "Projects", icon: "folder" },
  { name: "views", label: "Views", icon: "filter" },
  { name: "browse", label: "Browse", icon: "list" },
];

export function AndroidTabs() {
  const colors = useColors();
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors["bg-surface"] } }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="projects" />
      <Tabs.Screen name="views" />
      <Tabs.Screen name="browse" />
      <Tabs.Screen name="search" />
    </Tabs>
  );
}

// Material 3 Expressive floating toolbar: the current tab shows its label, the others only their
// icon, and the FAB beside it adds an item.
function FloatingTabBar({ state, navigateToTab, emitter }: BottomTabBarProps) {
  const colors = useColors();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const current = state.routes[state.index]?.name;

  return (
    <View style={[styles.bar, { bottom: bottom + floatingBarGap }]} pointerEvents="box-none">
      <View
        style={[
          styles.toolbar,
          { backgroundColor: colors["bg-raised"], borderColor: colors["border-strong"] },
        ]}
        accessibilityRole="tablist"
      >
        {tabs.map((tab) => {
          const route = state.routes.find((r) => r.name === tab.name);
          if (!route) return null;
          const focused = current === tab.name;
          const color = focused ? colors.accent : colors["text-secondary"];
          return (
            <Pressable
              key={tab.name}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: focused }}
              android_ripple={{ color: colors["bg-hover"], borderless: true }}
              onPress={() => {
                const event = emitter.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
              style={[
                styles.tab,
                focused && [styles.tabFocused, { backgroundColor: colors["accent-soft"] }],
              ]}
            >
              <Icon name={tab.icon} size={22} color={color} />
              {focused && (
                <Text
                  style={[styles.label, { color }]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.3}
                >
                  {tab.label}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add item"
        android_ripple={{ color: colors["accent-hover"] }}
        onPress={() => router.push("/add")}
        style={[styles.fab, { backgroundColor: colors.accent }]}
      >
        <Icon name="plus" size={24} color={colors["on-accent"]} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  toolbar: {
    flexShrink: 1,
    height: floatingBarHeight,
    borderRadius: floatingBarHeight / 2,
    padding: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 6,
  },
  tab: {
    minWidth: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  tabFocused: { paddingHorizontal: 16, gap: 8 },
  label: { fontSize: 14, fontWeight: "600" },
  fab: {
    width: floatingBarHeight,
    height: floatingBarHeight,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
    overflow: "hidden",
  },
});
