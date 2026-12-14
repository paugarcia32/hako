import type { ProjectSummary } from "@hako/schemas";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { EmptyState } from "../../components/empty-state.js";
import { Icon } from "../../components/icon.js";
import { errorMessage } from "../../lib/error-message.js";
import { itemQuery, useUpdateItem } from "../../queries/item-queries.js";
import { projectsQuery } from "../../queries/project-queries.js";
import { useHako } from "../../session/session-context.js";
import { projectColorToken } from "../../theme/project-color.js";
import { useColors } from "../../theme/use-colors.js";

// TODO(mobile-move): search and create a project from the sheet, as in the mocks.
export default function MoveToProjectSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const hako = useHako();
  const router = useRouter();
  const colors = useColors();
  const projects = useQuery(projectsQuery(hako));
  const current = useQuery(itemQuery(hako, id)).data?.project?.id ?? null;
  const update = useUpdateItem();

  const choose = (projectId: string | null) => {
    if (projectId !== current) update.mutate({ id, input: { projectId } });
    router.back();
  };
  const rows: (ProjectSummary | null)[] = [null, ...(projects.data ?? [])];

  return (
    <FlatList
      data={rows}
      keyExtractor={(project) => project?.id ?? "none"}
      style={{ backgroundColor: colors["bg-surface"] }}
      ListEmptyComponent={
        projects.isError ? (
          <EmptyState
            icon="alert"
            title="Couldn't load projects"
            description={errorMessage(projects.error)}
          />
        ) : undefined
      }
      renderItem={({ item: project }) => {
        const selected = (project?.id ?? null) === current;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            android_ripple={{ color: colors["bg-hover"] }}
            onPress={() => choose(project?.id ?? null)}
            style={({ pressed }) => [
              styles.row,
              pressed && { backgroundColor: colors["bg-hover"] },
            ]}
          >
            <View style={[styles.tile, { backgroundColor: colors["bg-hover"] }]}>
              <Icon
                name={project ? "folder" : "inbox"}
                size={20}
                color={
                  project ? colors[projectColorToken(project.color)] : colors["text-secondary"]
                }
              />
            </View>
            <Text style={[styles.name, { color: colors["text-primary"] }]} numberOfLines={1}>
              {project?.name ?? "No project"}
            </Text>
            {selected && <Icon name="check" size={20} color={colors.accent} />}
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 56,
    paddingHorizontal: 16,
  },
  tile: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  name: { flex: 1, fontSize: 16 },
});
