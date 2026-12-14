import { Platform } from "react-native";
import { AndroidTabs } from "../../components/android-tabs.js";
import { IosTabs } from "../../components/ios-tabs.js";

export default function TabsLayout() {
  return Platform.OS === "ios" ? <IosTabs /> : <AndroidTabs />;
}
