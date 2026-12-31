import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SectionTitle } from "../components/list-row.js";
import { errorMessage } from "../lib/error-message.js";
import { displayServerUrl } from "../lib/server-url.js";
import { useHako, useSession } from "../session/session-context.js";
import { useColors } from "../theme/use-colors.js";

// TODO(mobile-settings): appearance, API keys, sessions and the rest of the web's settings.
export default function SettingsScreen() {
  const colors = useColors();
  const hako = useHako();
  const { serverUrl, signOut } = useSession();
  const [signingOut, setSigningOut] = useState(false);
  const session = useQuery({
    queryKey: ["session"],
    queryFn: ({ signal }) => hako.auth.session(signal),
  });

  const confirmSignOut = () =>
    Alert.alert("Sign out of Hako?", "You'll need to sign in again on this device.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: () => {
          setSigningOut(true);
          signOut().catch((err: unknown) => {
            setSigningOut(false);
            Alert.alert("Couldn't sign out", errorMessage(err));
          });
        },
      },
    ]);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors["bg-surface"] }}
    >
      <SectionTitle title="Account" />
      <Row label="Email" value={session.data?.user.email ?? "…"} />
      <Row label="Server" value={serverUrl ? displayServerUrl(serverUrl) : ""} mono />
      <View style={styles.actions}>
        <Pressable
          onPress={confirmSignOut}
          disabled={signingOut}
          accessibilityRole="button"
          style={[styles.signOut, { borderColor: colors["border-control"] }]}
        >
          <Text style={[styles.signOutText, { color: colors.danger }]}>Sign out</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, { color: colors["text-primary"] }]}>{label}</Text>
      <Text
        style={[
          styles.rowValue,
          { color: colors["text-tertiary"] },
          mono && { fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace" },
        ]}
        numberOfLines={1}
        selectable
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    minHeight: 52,
    paddingHorizontal: 16,
  },
  rowLabel: { fontSize: 16 },
  rowValue: { flex: 1, fontSize: 15, textAlign: "right" },
  actions: { padding: 16, paddingTop: 32 },
  signOut: {
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  signOutText: { fontSize: 16, fontWeight: "600" },
});
