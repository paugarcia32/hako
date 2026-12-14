import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { errorMessage } from "../lib/error-message.js";
import { invalidateItems } from "../queries/item-queries.js";
import { useHako } from "../session/session-context.js";
import { useColors } from "../theme/use-colors.js";

// TODO(mobile-add): project, tags and a note, files, and the share sheet.
export default function AddItemSheet() {
  const hako = useHako();
  const router = useRouter();
  const colors = useColors();
  const queryClient = useQueryClient();
  const [url, setUrl] = useState("");
  const save = useMutation({
    mutationFn: (link: string) => hako.items.save({ url: link }),
    onSuccess: () => {
      void invalidateItems(queryClient);
      router.back();
    },
  });

  const canSave = url.trim() !== "" && !save.isPending;

  return (
    <View style={[styles.sheet, { backgroundColor: colors["bg-surface"] }]}>
      <TextInput
        value={url}
        onChangeText={setUrl}
        placeholder="https://"
        placeholderTextColor={colors["text-tertiary"]}
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        returnKeyType="done"
        onSubmitEditing={() => canSave && save.mutate(url.trim())}
        style={[
          styles.input,
          { color: colors["text-primary"], borderColor: colors["border-control"] },
        ]}
      />
      {save.isError && (
        <Text style={[styles.error, { color: colors.danger }]}>{errorMessage(save.error)}</Text>
      )}
      <Pressable
        accessibilityRole="button"
        disabled={!canSave}
        onPress={() => save.mutate(url.trim())}
        style={[styles.button, { backgroundColor: colors.accent, opacity: canSave ? 1 : 0.5 }]}
      >
        <Text style={[styles.buttonText, { color: colors["on-accent"] }]}>
          {save.isPending ? "Saving…" : "Save to Inbox"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { padding: 16, gap: 12 },
  input: { height: 52, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 16 },
  error: { fontSize: 14 },
  button: { height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  buttonText: { fontSize: 16, fontWeight: "600" },
});
