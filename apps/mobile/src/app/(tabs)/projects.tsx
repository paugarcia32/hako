import { formatCount } from "@hako/ui/format";
import { useQuery } from "@tanstack/react-query";
import { Link } from "expo-router";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { EmptyState } from "../../components/empty-state.js";
import { Icon } from "../../components/icon.js";
import { ScreenHeader } from "../../components/screen-header.js";
import { errorMessage } from "../../lib/error-message.js";
import { projectsQuery } from "../../queries/project-queries.js";
import { useHako } from "../../session/session-context.js";
import { projectColorToken } from "../../theme/project-color.js";
import { useColors } from "../../theme/use-colors.js";
import { useTabBarSpace } from "../../theme/use-tab-bar-space.js";

export default function ProjectsScreen() {
  const hako = useHako();
  const colors = useColors();
  const projects = useQuery(projectsQuery(hako));
  const bottomInset = useTabBarSpace();

  return (
    <FlatList
      data={projects.data ?? []}
      keyExtractor={(project) => project.id}
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors["bg-surface"] }}
      contentContainerStyle={{ paddingBottom: bottomInset }}
      ListHeaderComponent={<ScreenHeader title="Projects" />}
      ListEmptyComponent={
        projects.isError ? (
          <EmptyState
            icon="alert"
            title="Couldn't load projects"
            description={errorMessage(projects.error)}
          />
        ) : projects.isPending ? undefined : (
          <EmptyState
            icon="folder"
            title="No projects yet"
            description="Create projects in Hako's web app for now."
          />
        )
      }
      renderItem={({ item: project }) => (
        <Link href={{ pathname: "/project/[id]", params: { id: project.id } }} asChild>
          <Pressable
            android_ripple={{ color: colors["bg-hover"] }}
            style={({ pressed }) => [
              styles.row,
              pressed && { backgroundColor: colors["bg-hover"] },
            ]}
          >
            <View style={[styles.tile, { backgroundColor: colors["bg-hover"] }]}>
              <Icon name="folder" size={20} color={colors[projectColorToken(project.color)]} />
            </View>
            <Text style={[styles.name, { color: colors["text-primary"] }]} numberOfLines={1}>
              {project.name}
            </Text>
            <Text style={[styles.count, { color: colors["text-tertiary"] }]}>
              {formatCount(project.counts.inbox)}
            </Text>
          </Pressable>
        </Link>
      )}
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
  count: { fontSize: 15 },
});
