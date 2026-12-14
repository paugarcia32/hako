import type { ProjectRef } from "@hako/schemas";
import { StyleSheet, Text, View } from "react-native";
import { projectColorToken } from "../theme/project-color.js";
import { useColors } from "../theme/use-colors.js";

type Props = { project: Pick<ProjectRef, "name" | "color"> };

export function ProjectBadge({ project }: Props) {
  const colors = useColors();
  return (
    <View style={styles.badge}>
      <View style={[styles.dot, { backgroundColor: colors[projectColorToken(project.color)] }]} />
      <Text style={[styles.name, { color: colors["text-secondary"] }]} numberOfLines={1}>
        {project.name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: "row", alignItems: "center", gap: 5, maxWidth: 160 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  name: { fontSize: 13, fontWeight: "500" },
});
