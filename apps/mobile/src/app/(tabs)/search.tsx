import { useState } from "react";
import { Platform, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "../../components/icon.js";
import { ItemList } from "../../components/item-list.js";
import { useDebouncedValue } from "../../lib/use-debounced-value.js";
import { useColors } from "../../theme/use-colors.js";
import { useTabBarSpace } from "../../theme/use-tab-bar-space.js";

// TODO(mobile-search): filters, recent searches and the snippets the web shows.
export default function SearchScreen() {
  const colors = useColors();
  const { top } = useSafeAreaInsets();
  const [text, setText] = useState("");
  const q = useDebouncedValue(text.trim(), 300);
  const bottomInset = useTabBarSpace();

  return (
    <View style={[styles.screen, { backgroundColor: colors["bg-surface"], paddingTop: top + 8 }]}>
      <View style={[styles.field, { backgroundColor: colors["bg-hover"] }]}>
        <Icon name="search" size={20} color={colors["text-tertiary"]} />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Search everything"
          placeholderTextColor={colors["text-tertiary"]}
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={[styles.input, { color: colors["text-primary"] }]}
        />
      </View>
      {q === "" ? null : (
        <ItemList
          query={{ q }}
          bottomInset={bottomInset}
          emptyTitle="No results"
          emptyDescription="Try other words, or fewer."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  field: {
    marginHorizontal: 16,
    marginBottom: 8,
    height: Platform.OS === "android" ? 56 : 40,
    borderRadius: Platform.OS === "android" ? 28 : 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
  },
  input: { flex: 1, fontSize: 17 },
});
