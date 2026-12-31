import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SearchScreen } from "../components/search-screen.js";

// Android opens Search over the tabs from the search bar; iOS has it as the tab bar's search tab.
export default function FindScreen() {
  const { bottom } = useSafeAreaInsets();
  return <SearchScreen bottomInset={bottom} />;
}
