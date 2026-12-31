import { useQuery } from "@tanstack/react-query";
import { Stack, useLocalSearchParams } from "expo-router";
import { ItemList } from "../../components/item-list.js";
import { projectsQuery } from "../../queries/project-queries.js";
import { useHako } from "../../session/session-context.js";

export default function ProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const hako = useHako();
  const project = useQuery(projectsQuery(hako)).data?.find((p) => p.id === id);

  return (
    <>
      <Stack.Screen options={{ title: project?.name ?? "" }} />
      <ItemList query={{ project: id }} emptyTitle="No items in this project" />
    </>
  );
}
