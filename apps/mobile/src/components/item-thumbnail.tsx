import type { ItemSummary } from "@hako/schemas";
import { formatDuration } from "@hako/ui/format";
import { itemTypeLook } from "@hako/ui/native";
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";
import { useHako, useSession } from "../session/session-context.js";
import { useColors } from "../theme/use-colors.js";
import { Icon } from "./icon.js";

type Props = {
  item: Pick<ItemSummary, "type" | "image" | "durationSeconds">;
  size: number;
  radius: number;
};

export function ItemThumbnail({ item, size, radius }: Props) {
  const colors = useColors();
  const hako = useHako();
  const { authorizedSource } = useSession();
  return (
    <View
      style={[
        styles.box,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: colors["bg-hover"],
          borderColor: colors.border,
        },
      ]}
    >
      {item.image ? (
        <Image
          source={authorizedSource(hako.assetUrl(item.image.id, "thumb"))}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
        />
      ) : (
        <Icon name={itemTypeLook[item.type].icon} size={20} color={colors["text-faint"]} />
      )}
      {item.type === "video" && item.durationSeconds !== undefined && (
        <View style={styles.duration}>
          <Text style={styles.durationText}>{formatDuration(item.durationSeconds)}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  duration: {
    position: "absolute",
    right: 4,
    bottom: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: "rgba(0,0,0,0.62)",
  },
  durationText: { color: "rgb(255,255,255)", fontSize: 10, fontWeight: "600" },
});
