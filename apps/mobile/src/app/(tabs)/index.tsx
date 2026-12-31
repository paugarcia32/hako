import { formatCount } from "@hako/ui/format";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Platform, View } from "react-native";
import { FilterChips } from "../../components/filter-chips.js";
import { ItemList } from "../../components/item-list.js";
import { RoundButton } from "../../components/round-button.js";
import { ScreenHeader } from "../../components/screen-header.js";
import { inboxFilterQuery } from "../../lib/inbox-filter-query.js";
import type { InboxFilter } from "../../models/inbox-filter.js";
import { statusCountsQuery } from "../../queries/item-queries.js";
import { useHako } from "../../session/session-context.js";
import { useTabBarSpace } from "../../theme/use-tab-bar-space.js";

export default function InboxScreen() {
  const hako = useHako();
  const router = useRouter();
  const [filter, setFilter] = useState<InboxFilter>("inbox");
  const counts = useQuery(statusCountsQuery(hako)).data;
  const bottomInset = useTabBarSpace();

  const header = (
    <View>
      <ScreenHeader
        title="Inbox"
        searchLabel="Search in Inbox"
        {...(counts && { subtitle: `${formatCount(counts.inbox)} to triage` })}
        actions={
          Platform.OS === "ios" && (
            <RoundButton
              icon="plus"
              label="Add item"
              prominent
              onPress={() => router.push("/add")}
            />
          )
        }
      />
      <FilterChips<InboxFilter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: "inbox", label: "Inbox", ...(counts && { count: counts.inbox }) },
          { value: "all", label: "All", ...(counts && { count: counts.all }) },
          { value: "archived", label: "Archive" },
        ]}
      />
    </View>
  );

  return (
    <ItemList
      query={inboxFilterQuery(filter)}
      header={header}
      bottomInset={bottomInset}
      emptyTitle={filter === "inbox" ? "Inbox zero" : "Nothing here yet"}
      {...(filter === "inbox" && {
        emptyDescription: "New links, videos and files you save land here.",
      })}
    />
  );
}
