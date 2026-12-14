import { ScrollView } from "react-native";
import { EmptyState } from "../../components/empty-state.js";
import { ScreenHeader } from "../../components/screen-header.js";
import { useColors } from "../../theme/use-colors.js";

// TODO(mobile-views): quick filters, saved views and tags, as in the mocks.
export default function ViewsScreen() {
  const colors = useColors();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors["bg-surface"] }}
    >
      <ScreenHeader title="Views" />
      <EmptyState
        icon="filter"
        title="Saved views are on their way"
        description="Quick filters, your saved views and tags will live here."
      />
    </ScrollView>
  );
}
