import NetInfo from "@react-native-community/netinfo";
import { PropsWithChildren, useEffect } from "react";
import { supabase, hasSupabaseConfig } from "@/lib/supabase";
import { migrateDatabase } from "@/db/migrate";
import { useExpenseStore } from "@/store/expenses";
import { useSessionStore } from "@/store/session";

export function AppProvider({ children }: PropsWithChildren) {
  const setSession = useSessionStore((state) => state.setSession);
  const setLoading = useSessionStore((state) => state.setLoading);
  const loadExpenses = useExpenseStore((state) => state.load);
  const syncPending = useExpenseStore((state) => state.syncPending);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      await migrateDatabase();
      await loadExpenses();

      if (hasSupabaseConfig()) {
        const { data } = await supabase.auth.getSession();
        if (mounted) setSession(data.session);
      }

      if (mounted) setLoading(false);
    }

    bootstrap();

    const authSubscription = hasSupabaseConfig()
      ? supabase.auth.onAuthStateChange((_event, session) => setSession(session)).data.subscription
      : undefined;

    const netSubscription = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        syncPending();
      }
    });

    return () => {
      mounted = false;
      authSubscription?.unsubscribe();
      netSubscription();
    };
  }, [loadExpenses, setLoading, setSession, syncPending]);

  return children;
}
