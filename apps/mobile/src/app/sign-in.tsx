import type { SetupStatusResponse } from "@hako/schemas";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "../components/icon.js";
import { errorMessage } from "../lib/error-message.js";
import { normalizeServerUrl } from "../lib/server-url.js";
import { useSession } from "../session/session-context.js";
import { useColors } from "../theme/use-colors.js";

const android = Platform.OS === "android";

// Server first, then the server's single sign-on (a passkey through the system browser with Pocket
// ID) or email and password.
export default function SignInScreen() {
  const colors = useColors();
  const { top, bottom } = useSafeAreaInsets();
  const session = useSession();
  const [serverInput, setServerInput] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [server, setServer] = useState<{ url: string; status: SetupStatusResponse }>();

  const check = useMutation({
    mutationFn: async (input: string) => {
      const url = normalizeServerUrl(input);
      if (!url) throw new Error("Enter the address of your Hako, like hako.example.com");
      const status = await session.clientFor(url).auth.setupStatus();
      return { url, status };
    },
    onSuccess: setServer,
  });
  const oidc = useMutation({
    mutationFn: (url: string) => session.signInWithOidc(url),
  });
  const passwordSignIn = useMutation({
    mutationFn: (url: string) => session.signInWithPassword(url, email.trim(), password),
  });

  const error = check.error ?? oidc.error ?? passwordSignIn.error;
  const busy = check.isPending || oidc.isPending || passwordSignIn.isPending;
  const field = [
    android ? styles.androidField : styles.iosField,
    {
      borderColor: colors["border-control"],
      backgroundColor: android ? "transparent" : colors["bg-hover"],
      color: colors["text-primary"],
    },
  ];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: colors[android ? "bg-surface" : "bg-app"] }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingTop: top + 56, paddingBottom: bottom + 24 },
        ]}
      >
        <View
          style={[
            styles.logo,
            { backgroundColor: colors["text-primary"] },
            !android && styles.logoCentered,
          ]}
        >
          <Icon name="layers" size={28} color={colors["bg-surface"]} />
        </View>
        <Text
          style={[
            android ? styles.androidTitle : styles.iosTitle,
            { color: colors["text-primary"] },
          ]}
        >
          {android ? "Sign in to Hako" : "Welcome to Hako"}
        </Text>
        <Text
          style={[styles.lead, !android && styles.centered, { color: colors["text-secondary"] }]}
        >
          Connect to your server to open your library.
        </Text>

        <View style={styles.serverRow}>
          <TextInput
            value={serverInput}
            onChangeText={(text) => {
              setServerInput(text);
              if (server) setServer(undefined);
            }}
            onSubmitEditing={() => check.mutate(serverInput)}
            placeholder="Server, like hako.example.com"
            placeholderTextColor={colors["text-tertiary"]}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="next"
            accessibilityLabel="Server"
            style={[field, styles.mono, { flex: 1 }]}
          />
          {server && (
            <View style={styles.serverOk} accessibilityLabel="Server found">
              <Icon name="check" size={20} color={colors.success} />
            </View>
          )}
        </View>

        {!server && (
          <PrimaryButton
            label="Continue"
            busy={check.isPending}
            disabled={busy}
            onPress={() => check.mutate(serverInput)}
          />
        )}

        {server?.status.oidcName && (
          <View style={styles.block}>
            <PrimaryButton
              label={`Continue with ${server.status.oidcName}`}
              icon="key"
              busy={oidc.isPending}
              disabled={busy}
              onPress={() => oidc.mutate(server.url)}
            />
            <Text style={[styles.hint, { color: colors["text-tertiary"] }]}>
              Opens your server's single sign-on, where you can use your passkey.
            </Text>
          </View>
        )}

        {server && (
          <View style={styles.block}>
            {server.status.oidcName && (
              <View style={styles.divider}>
                <View style={[styles.rule, { backgroundColor: colors["border-strong"] }]} />
                <Text style={[styles.hint, { color: colors["text-tertiary"] }]}>
                  or with a password
                </Text>
                <View style={[styles.rule, { backgroundColor: colors["border-strong"] }]} />
              </View>
            )}
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
              placeholderTextColor={colors["text-tertiary"]}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="username"
              style={field}
            />
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              placeholderTextColor={colors["text-tertiary"]}
              secureTextEntry
              autoComplete="current-password"
              textContentType="password"
              onSubmitEditing={() => passwordSignIn.mutate(server.url)}
              style={field}
            />
            <SecondaryButton
              label="Sign in with password"
              busy={passwordSignIn.isPending}
              disabled={busy || email.trim() === "" || password === ""}
              onPress={() => passwordSignIn.mutate(server.url)}
            />
          </View>
        )}

        {error && (
          <Text style={[styles.error, { color: colors.danger }]} accessibilityLiveRegion="polite">
            {errorMessage(error)}
          </Text>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  busy: boolean;
  disabled: boolean;
  icon?: "key";
};

function PrimaryButton({ label, onPress, busy, disabled, icon }: ButtonProps) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.button,
        { backgroundColor: colors.accent, opacity: disabled && !busy ? 0.6 : 1 },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={colors["on-accent"]} />
      ) : (
        <>
          {icon && <Icon name={icon} size={20} color={colors["on-accent"]} />}
          <Text style={[styles.buttonText, { color: colors["on-accent"] }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

function SecondaryButton({ label, onPress, busy, disabled }: ButtonProps) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.button,
        android
          ? { borderWidth: 1, borderColor: colors["border-control"] }
          : { backgroundColor: colors["bg-hover"] },
        { opacity: disabled && !busy ? 0.6 : 1 },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={colors["text-primary"]} />
      ) : (
        <Text
          style={[styles.buttonText, { color: android ? colors.accent : colors["text-primary"] }]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, gap: 16 },
  logo: { width: 52, height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  logoCentered: { alignSelf: "center", width: 68, height: 68, borderRadius: 18 },
  androidTitle: { fontSize: 32, lineHeight: 40, fontWeight: "500", letterSpacing: -0.3 },
  iosTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
    letterSpacing: -0.4,
    textAlign: "center",
  },
  lead: { fontSize: 16, lineHeight: 24, marginBottom: 8 },
  centered: { textAlign: "center" },
  serverRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  serverOk: { width: 28, alignItems: "center" },
  androidField: {
    height: 56,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  iosField: { height: 48, borderRadius: 12, paddingHorizontal: 14, fontSize: 17 },
  mono: { fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace", fontSize: 15 },
  block: { gap: 12 },
  hint: { fontSize: 13, textAlign: "center" },
  divider: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 8 },
  rule: { flex: 1, height: StyleSheet.hairlineWidth },
  button: {
    height: android ? 56 : 52,
    borderRadius: android ? 16 : 26,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  buttonText: { fontSize: 16, fontWeight: "600" },
  error: { fontSize: 15, lineHeight: 21, textAlign: "center" },
});
