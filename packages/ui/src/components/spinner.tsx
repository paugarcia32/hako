import type { IconSize } from "../models/icon-size.js";
import { Icon } from "./icon.js";

type Props = { size?: IconSize; label?: string; className?: string };

export function Spinner({ size = "button", label = "Loading", className }: Props) {
  return <Icon name="loader" size={size} spin label={label} className={className} />;
}
