import type { ItemSummary } from "@hako/schemas";
import { formatRowDate } from "@hako/ui/format";
import { Link } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { itemMetaLine, sourceInitial } from "../lib/item-meta.js";
import { useColors } from "../theme/use-colors.js";
import { ItemThumbnail } from "./item-thumbnail.js";
import { ProjectBadge } from "./project-badge.js";
import { TagChip } from "./tag-chip.js";

type Props = { item: ItemSummary };

const android = Platform.OS === "android";

export function ItemRow({ item }: Props) {
  const colors = useColors();
  const unread = item.status === "inbox";
  const fetching = item.fetchStatus === "pending" && item.untitled;

  return (
    <Link href={{ pathname: "/item/[id]", params: { id: item.id } }} asChild>
      <Pressable
        android_ripple={{ color: colors["bg-hover"] }}
        style={({ pressed }) => [
          styles.row,
          { backgroundColor: colors["bg-surface"] },
          pressed && !android && { backgroundColor: colors["bg-hover"] },
        ]}
      >
        {android ? (
          <View style={[styles.avatar, { backgroundColor: colors["bg-hover"] }]}>
            <Text style={[styles.avatarText, { color: colors["text-secondary"] }]}>
              {sourceInitial(item)}
            </Text>
          </View>
        ) : (
          <View style={styles.dotColumn}>
            {unread && <View style={[styles.dot, { backgroundColor: colors.accent }]} />}
          </View>
        )}
        <View style={styles.body}>
          <View style={styles.metaRow}>
            <Text style={[styles.meta, { color: colors["text-tertiary"] }]} numberOfLines={1}>
              {itemMetaLine(item)}
            </Text>
            <Text
              style={[
                styles.date,
                { color: unread && android ? colors["text-primary"] : colors["text-tertiary"] },
                unread && android && styles.dateUnread,
              ]}
            >
              {formatRowDate(item.createdAt)}
            </Text>
          </View>
          <Text
            numberOfLines={2}
            style={[
              styles.title,
              { color: unread ? colors["text-primary"] : colors["text-secondary"] },
              !unread && android && styles.titleRead,
            ]}
          >
            {fetching ? "Fetching…" : item.title}
          </Text>
          {(item.project || item.tags.length > 0) && (
            <View style={styles.chips}>
              {item.project && <ProjectBadge project={item.project} />}
              {item.tags.slice(0, 3).map((tag) => (
                <TagChip key={tag} label={tag} />
              ))}
            </View>
          )}
        </View>
        <ItemThumbnail item={item} size={android ? 56 : 64} radius={android ? 12 : 10} />
        {!android && (
          <View style={[styles.separator, { borderBottomColor: colors["border-strong"] }]} />
        )}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: android ? 14 : 10,
    paddingVertical: 12,
    paddingLeft: android ? 16 : 12,
    paddingRight: 16,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 16, fontWeight: "600" },
  dotColumn: { width: 10, alignItems: "center" },
  dot: { width: 9, height: 9, borderRadius: 4.5, marginTop: 7 },
  body: { flex: 1, minWidth: 0, gap: android ? 3 : 4 },
  metaRow: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  meta: { flex: 1, fontSize: android ? 14 : 13 },
  date: { fontSize: android ? 12 : 13 },
  dateUnread: { fontWeight: "600" },
  title: { fontSize: 16, lineHeight: android ? 22 : 21, fontWeight: "600" },
  titleRead: { fontWeight: "400" },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 3 },
  separator: {
    position: "absolute",
    left: 32,
    right: 0,
    bottom: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
