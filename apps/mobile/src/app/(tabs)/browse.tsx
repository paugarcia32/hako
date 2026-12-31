import { formatCount } from "@hako/ui/format";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { ScrollView } from "react-native";
import { ListRow, SectionTitle } from "../../components/list-row.js";
import { ScreenHeader } from "../../components/screen-header.js";
import { statusCountsQuery } from "../../queries/item-queries.js";
import { useHako } from "../../session/session-context.js";
import { useColors } from "../../theme/use-colors.js";
import { useTabBarSpace } from "../../theme/use-tab-bar-space.js";

// TODO(mobile-browse): Feeds, Trash, Import and export, and agent activity.
export default function BrowseScreen() {
  const hako = useHako();
  const router = useRouter();
  const colors = useColors();
  const counts = useQuery(statusCountsQuery(hako)).data;
  const bottomInset = useTabBarSpace();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors["bg-surface"] }}
      contentContainerStyle={{ paddingBottom: bottomInset }}
    >
      <ScreenHeader title="Browse" />
      <SectionTitle title="Library" />
      <ListRow
        icon="layers"
        label="All items"
        {...(counts && { detail: formatCount(counts.all) })}
        onPress={() => router.push({ pathname: "/library/[status]", params: { status: "all" } })}
      />
      <ListRow
        icon="archive"
        label="Archive"
        {...(counts && { detail: formatCount(counts.archived) })}
        onPress={() =>
          router.push({ pathname: "/library/[status]", params: { status: "archived" } })
        }
      />
      <SectionTitle title="Tools" />
      <ListRow icon="settings" label="Settings" onPress={() => router.push("/settings")} />
    </ScrollView>
  );
}
