import type { ItemDetail } from "@hako/schemas";
import type { IconName } from "@hako/ui/native";
import { useQuery } from "@tanstack/react-query";
import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import { Image } from "expo-image";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState } from "../../components/empty-state.js";
import { Icon } from "../../components/icon.js";
import { ProjectBadge } from "../../components/project-badge.js";
import { TagChip } from "../../components/tag-chip.js";
import { contentPreview } from "../../lib/content-preview.js";
import { errorMessage } from "../../lib/error-message.js";
import { itemMetaLine } from "../../lib/item-meta.js";
import { itemQuery, useUpdateItem } from "../../queries/item-queries.js";
import { useHako, useSession } from "../../session/session-context.js";
import { useColors } from "../../theme/use-colors.js";

const android = Platform.OS === "android";

export default function ItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const hako = useHako();
  const colors = useColors();
  const item = useQuery(itemQuery(hako, id));

  return (
    <>
      <Stack.Screen
        options={{
          title: "",
          headerRight: () => item.data && <HeaderActions item={item.data} />,
        }}
      />
      {item.data ? (
        <ItemBody item={item.data} />
      ) : (
        <View style={[styles.center, { backgroundColor: colors["bg-surface"] }]}>
          {item.isError ? (
            <EmptyState
              icon="alert"
              title="Couldn't open the item"
              description={errorMessage(item.error)}
            />
          ) : (
            <ActivityIndicator color={colors["text-tertiary"]} />
          )}
        </View>
      )}
    </>
  );
}

function HeaderActions({ item }: { item: ItemDetail }) {
  const colors = useColors();
  if (!item.url) return null;
  const url = item.url;
  return (
    <View style={styles.headerActions}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Share"
        hitSlop={8}
        onPress={() => void Share.share(android ? { message: url } : { url })}
      >
        <Icon name="upload" size={22} color={colors["text-primary"]} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open original"
        hitSlop={8}
        onPress={() => void WebBrowser.openBrowserAsync(url)}
      >
        <Icon name="external" size={22} color={colors["text-primary"]} />
      </Pressable>
    </View>
  );
}

function ItemBody({ item }: { item: ItemDetail }) {
  const colors = useColors();
  const hako = useHako();
  const { authorizedSource } = useSession();
  const { bottom } = useSafeAreaInsets();
  const paragraphs = item.description ? [item.description] : contentPreview(item.contentMd);
  const read = item.status !== "inbox";
  const update = useUpdateItem();

  return (
    <View style={{ flex: 1, backgroundColor: colors["bg-surface"] }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: bottom + 120 }]}
      >
        {item.image && (
          <Image
            source={authorizedSource(hako.assetUrl(item.image.id, "card"))}
            style={[
              styles.hero,
              { aspectRatio: Math.max(item.image.width / item.image.height, 1.6) },
            ]}
            contentFit="cover"
          />
        )}
        <Text style={[styles.meta, { color: colors["text-tertiary"] }]}>
          {[itemMetaLine(item), item.author].filter(Boolean).join(" · ")}
        </Text>
        <Text style={[styles.title, { color: colors["text-primary"] }]} selectable>
          {item.title}
        </Text>
        <View style={styles.chips}>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              update.mutate({ id: item.id, input: { status: read ? "inbox" : "read" } })
            }
            style={[
              styles.chip,
              read
                ? { backgroundColor: colors["accent-soft"] }
                : { borderWidth: 1, borderColor: colors["border-control"] },
            ]}
          >
            <Icon name="check" size={16} color={read ? colors.accent : colors["text-secondary"]} />
            <Text style={[styles.chipText, { color: colors["text-primary"] }]}>
              {read ? "Read" : "Mark read"}
            </Text>
          </Pressable>
          {item.project && <ProjectBadge project={item.project} />}
          {item.tags.map((tag) => (
            <TagChip key={tag} label={tag} />
          ))}
          {item.suggestedTags.map((tag) => (
            <TagChip key={tag} label={tag} suggested />
          ))}
        </View>
        {paragraphs.map((paragraph) => (
          <Text
            key={paragraph}
            style={[styles.paragraph, { color: colors["text-primary"] }]}
            selectable
          >
            {paragraph}
          </Text>
        ))}
      </ScrollView>
      <ItemActions item={item} />
    </View>
  );
}

// iOS: a floating Liquid Glass bar with the primary action beside it. Android: a bottom app bar
// with the primary action as its FAB.
function ItemActions({ item }: { item: ItemDetail }) {
  const colors = useColors();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const update = useUpdateItem();
  const archived = item.status === "archived";

  const toggleArchive = () => {
    update.mutate({ id: item.id, input: { status: archived ? "inbox" : "archived" } });
    if (!archived) router.back();
  };
  const buttons = (
    <>
      <ActionButton
        icon={archived ? "inbox" : "archive"}
        label={archived ? "Move to Inbox" : "Archive"}
        onPress={toggleArchive}
      />
      <ActionButton
        icon="folder"
        label="Move to project"
        onPress={() => router.push({ pathname: "/move/[id]", params: { id: item.id } })}
      />
    </>
  );
  const url = item.url;
  const primary = url && (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open"
      onPress={() => void WebBrowser.openBrowserAsync(url)}
      style={
        android
          ? [styles.androidFab, { backgroundColor: colors["accent-soft"] }]
          : [styles.iosPrimary, { backgroundColor: colors.accent }]
      }
    >
      <Icon name="book" size={22} color={android ? colors.accent : colors["on-accent"]} />
      {!android && (
        <Text style={[styles.iosPrimaryText, { color: colors["on-accent"] }]}>Open</Text>
      )}
    </Pressable>
  );

  if (android) {
    return (
      <View
        style={[
          styles.androidBar,
          { backgroundColor: colors["bg-app"], paddingBottom: bottom + 12 },
        ]}
      >
        {buttons}
        <View style={{ flex: 1 }} />
        {primary}
      </View>
    );
  }
  return (
    <View style={[styles.iosBar, { bottom: bottom + 8 }]}>
      {isLiquidGlassAvailable() ? (
        <GlassView style={styles.iosGroup}>{buttons}</GlassView>
      ) : (
        <View
          style={[
            styles.iosGroup,
            {
              backgroundColor: colors["bg-raised"],
              borderColor: colors["border-strong"],
              borderWidth: StyleSheet.hairlineWidth,
            },
          ]}
        >
          {buttons}
        </View>
      )}
      {primary}
    </View>
  );
}

function ActionButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: colors["bg-hover"], borderless: true }}
      style={styles.actionButton}
    >
      <Icon
        name={icon}
        size={22}
        color={android ? colors["text-secondary"] : colors["text-primary"]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  headerActions: { flexDirection: "row", gap: 20, alignItems: "center" },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 14 },
  hero: { width: "100%", borderRadius: 16 },
  meta: { fontSize: 14 },
  title: { fontSize: 26, lineHeight: 32, fontWeight: android ? "500" : "600", letterSpacing: -0.3 },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  chip: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  chipText: { fontSize: 14, fontWeight: "500" },
  paragraph: { fontSize: 17, lineHeight: 27 },
  actionButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  androidBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 12,
    paddingLeft: 4,
    paddingRight: 16,
  },
  androidFab: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  iosBar: { position: "absolute", left: 16, right: 16, flexDirection: "row", gap: 10 },
  iosGroup: {
    flex: 1,
    height: 56,
    borderRadius: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 8,
    overflow: "hidden",
  },
  iosPrimary: {
    height: 56,
    paddingHorizontal: 22,
    borderRadius: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iosPrimaryText: { fontSize: 16, fontWeight: "600" },
});
