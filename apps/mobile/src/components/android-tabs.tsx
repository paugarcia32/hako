import { useRouter } from "expo-router";
import { type MaterialTopTabBarProps, TopTabs } from "expo-router/js-top-tabs";
import { Animated, Pressable, StyleSheet, View } from "react-native";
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

const toolbarPadding = 8;
const slotWidth = 56;

// The tabs are pages of a pager: a horizontal swipe moves to the next or previous one, and the
// bar follows the swipe as it happens.
export function AndroidTabs() {
  const colors = useColors();
  return (
    <TopTabs
      tabBarPosition="bottom"
      overScrollMode="never"
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ sceneStyle: { backgroundColor: colors["bg-surface"] } }}
    >
      <TopTabs.Screen name="index" />
      <TopTabs.Screen name="projects" />
      <TopTabs.Screen name="views" />
      <TopTabs.Screen name="browse" />
      {/* Android opens Search over the tabs (`find`), so it isn't a page here. */}
      <TopTabs.Protected guard={false}>
        <TopTabs.Screen name="search" />
      </TopTabs.Protected>
    </TopTabs>
  );
}

// Material 3 Expressive floating toolbar with the FAB beside it. The pill under the current tab
// slides with the pager's position, and each icon fades to the accent color as its page arrives.
function FloatingTabBar({ state, navigateToTab, emitter, position }: MaterialTopTabBarProps) {
  const colors = useColors();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const routes = tabs.flatMap((tab) => {
    const route = state.routes.find((r) => r.name === tab.name);
    return route ? [{ tab, route }] : [];
  });
  const last = Math.max(routes.length - 1, 1);
  const pillX = position.interpolate({
    inputRange: [0, last],
    outputRange: [0, last * slotWidth],
    extrapolate: "clamp",
  });

  return (
    <View style={[styles.bar, { bottom: bottom + floatingBarGap }]} pointerEvents="box-none">
      <View
        style={[
          styles.toolbar,
          { backgroundColor: colors["bg-raised"], borderColor: colors["border-strong"] },
        ]}
        accessibilityRole="tablist"
      >
        <Animated.View
          style={[
            styles.pill,
            { backgroundColor: colors["accent-soft"], transform: [{ translateX: pillX }] },
          ]}
        />
        {routes.map(({ tab, route }, index) => {
          const focused = state.index === state.routes.indexOf(route);
          const arrival = position.interpolate({
            inputRange: [index - 1, index, index + 1],
            outputRange: [0, 1, 0],
            extrapolate: "clamp",
          });
          return (
            <Pressable
              key={route.key}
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
              style={styles.tab}
            >
              <Icon name={tab.icon} size={22} color={colors["text-secondary"]} />
              <Animated.View style={[styles.activeIcon, { opacity: arrival }]}>
                <Icon name={tab.icon} size={22} color={colors.accent} />
              </Animated.View>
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
    height: floatingBarHeight,
    borderRadius: floatingBarHeight / 2,
    padding: toolbarPadding,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 6,
  },
  pill: {
    position: "absolute",
    left: toolbarPadding,
    top: toolbarPadding,
    width: slotWidth,
    height: floatingBarHeight - toolbarPadding * 2,
    borderRadius: (floatingBarHeight - toolbarPadding * 2) / 2,
  },
  tab: {
    width: slotWidth,
    height: floatingBarHeight - toolbarPadding * 2,
    alignItems: "center",
    justifyContent: "center",
  },
  activeIcon: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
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
