import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { Button, HelperText, Text, TextInput } from "react-native-paper";
import { Screen } from "@/components/Screen";
import { hasSupabaseConfig, supabase } from "@/lib/supabase";
import { useSessionStore } from "@/store/session";

export function AuthScreen() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const setSession = useSessionStore((state) => state.setSession);

  async function submit() {
    setError(null);

    if (!hasSupabaseConfig()) {
      setSession({ access_token: "offline", token_type: "bearer", user: { id: "offline", app_metadata: {}, user_metadata: {}, aud: "authenticated", created_at: new Date().toISOString() }, expires_in: 3600, refresh_token: "offline" } as never);
      router.replace("/(tabs)/dashboard");
      return;
    }

    const result =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

    if (result.error) {
      setError(result.error.message);
      return;
    }

    setSession(result.data.session);
    router.replace("/(tabs)/dashboard");
  }

  return (
    <Screen title="Expense Tracker" subtitle="Sign in to sync, or continue offline until Supabase is configured.">
      <View className="gap-4 rounded-lg border border-line bg-white p-4">
        <View className="flex-row gap-2">
          <Button mode={mode === "login" ? "contained" : "outlined"} onPress={() => setMode("login")}>
            Login
          </Button>
          <Button mode={mode === "register" ? "contained" : "outlined"} onPress={() => setMode("register")}>
            Register
          </Button>
        </View>
        <TextInput label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" mode="outlined" />
        <TextInput label="Password" value={password} onChangeText={setPassword} secureTextEntry mode="outlined" />
        {!hasSupabaseConfig() ? <Text className="text-muted">Supabase keys are empty, so this build uses offline mode.</Text> : null}
        {error ? <HelperText type="error">{error}</HelperText> : null}
        <Button mode="contained" icon="login" onPress={submit}>
          {mode === "login" ? "Login" : "Create account"}
        </Button>
      </View>
    </Screen>
  );
}
