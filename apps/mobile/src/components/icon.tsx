import type { IconName } from "@hako/ui/native";
import { iconGlyphs } from "@hako/ui/native";
import { HugeiconsIcon } from "@hugeicons/react-native";

type Props = { name: IconName; size?: number; color: string; strokeWidth?: number };

export function Icon({ name, size = 22, color, strokeWidth = 1.5 }: Props) {
  return (
    <HugeiconsIcon icon={iconGlyphs[name]} size={size} color={color} strokeWidth={strokeWidth} />
  );
}
