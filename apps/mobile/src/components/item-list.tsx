import type { ItemListQuery, ItemSummary } from "@hako/schemas";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { errorMessage } from "../lib/error-message.js";
import { itemListQuery, useUpdateItem } from "../queries/item-queries.js";
import { useHako } from "../session/session-context.js";
import { useColors } from "../theme/use-colors.js";
import { EmptyState } from "./empty-state.js";
import { ItemRow } from "./item-row.js";
import { SwipeToArchive } from "./swipe-to-archive.js";

type Props = {
  query: ItemListQuery;
  header?: ReactElement;
  emptyTitle: string;
  emptyDescription?: string;
  bottomInset?: number;
};

export function ItemList({ query, header, emptyTitle, emptyDescription, bottomInset = 0 }: Props) {
  const hako = useHako();
  const colors = useColors();
  const list = useInfiniteQuery(itemListQuery(hako, query));
  const update = useUpdateItem();
  const items = list.data?.pages.flatMap((page) => page.items) ?? [];

  const swipeAction = (item: ItemSummary) =>
    item.status === "archived"
      ? { label: "Inbox", status: "inbox" as const }
      : { label: "Archive", status: "archived" as const };

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors["bg-surface"] }}
      contentContainerStyle={{ paddingBottom: bottomInset }}
      ListHeaderComponent={header}
      renderItem={({ item }) => {
        const action = swipeAction(item);
        return (
          <SwipeToArchive
            label={action.label}
            onSwipe={() => update.mutate({ id: item.id, input: { status: action.status } })}
          >
            <ItemRow item={item} />
          </SwipeToArchive>
        );
      }}
      onEndReachedThreshold={0.5}
      onEndReached={() => {
        if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
      }}
      refreshControl={
        <RefreshControl
          refreshing={list.isRefetching && !list.isFetchingNextPage}
          onRefresh={() => void list.refetch()}
          tintColor={colors["text-tertiary"]}
          colors={[colors.accent]}
        />
      }
      ListEmptyComponent={
        list.isPending ? (
          <ActivityIndicator style={styles.loading} color={colors["text-tertiary"]} />
        ) : list.isError ? (
          <EmptyState
            icon="alert"
            title="Couldn't load the items"
            description={errorMessage(list.error)}
          />
        ) : (
          <EmptyState
            icon="inbox"
            title={emptyTitle}
            {...(emptyDescription !== undefined && { description: emptyDescription })}
          />
        )
      }
      ListFooterComponent={
        list.isFetchingNextPage ? (
          <ActivityIndicator style={styles.loading} color={colors["text-tertiary"]} />
        ) : list.isFetchNextPageError ? (
          <Text style={[styles.footerError, { color: colors.danger }]}>
            {errorMessage(list.error)}
          </Text>
        ) : (
          <View />
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  loading: { paddingVertical: 32 },
  footerError: { textAlign: "center", padding: 16, fontSize: 14 },
});
