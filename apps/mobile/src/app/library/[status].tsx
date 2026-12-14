import { Stack, useLocalSearchParams } from "expo-router";
import { ItemList } from "../../components/item-list.js";

export default function LibraryScreen() {
  const { status } = useLocalSearchParams<{ status: string }>();
  const archive = status === "archived";

  return (
    <>
      <Stack.Screen options={{ title: archive ? "Archive" : "All items" }} />
      <ItemList query={archive ? { status: "archived" } : {}} emptyTitle="Nothing here yet" />
    </>
  );
}
