import { useEffect, useState } from "react";
import { router } from "expo-router";
import { View } from "react-native";
import { Button, Text, TextInput } from "react-native-paper";
import { Screen } from "@/components/Screen";
import { hasSupabaseConfig, supabase } from "@/lib/supabase";
import { currentMonthKey, formatMoney } from "@/lib/date";
import { useExpenseStore } from "@/store/expenses";
import { useSessionStore } from "@/store/session";

export function SettingsScreen() {
  const categories = useExpenseStore((state) => state.categories);
  const expenses = useExpenseStore((state) => state.expenses);
  const syncPending = useExpenseStore((state) => state.syncPending);
  const updateCategoryBudget = useExpenseStore((state) => state.updateCategoryBudget);
  const setSession = useSessionStore((state) => state.setSession);
  const session = useSessionStore((state) => state.session);
  const [budgetDrafts, setBudgetDrafts] = useState<Record<string, string>>({});
  const pendingCount = expenses.filter((expense) => expense.syncStatus !== "synced").length;
  const monthKey = currentMonthKey();
  const monthExpenses = expenses.filter((expense) => expense.date.startsWith(monthKey));
  const monthTotal = monthExpenses.reduce((sum, expense) => sum + expense.total, 0);
  const budgetTotal = categories.reduce((sum, category) => sum + (category.budget ?? 0), 0);

  useEffect(() => {
    setBudgetDrafts(Object.fromEntries(categories.map((category) => [category.id, category.budget ? String(category.budget) : ""])));
  }, [categories]);

  async function saveBudget(categoryId: string) {
    const value = Number(budgetDrafts[categoryId] || 0);
    await updateCategoryBudget(categoryId, Number.isFinite(value) && value > 0 ? value : null);
  }

  async function saveAllBudgets() {
    for (const category of categories) {
      const value = Number(budgetDrafts[category.id] || 0);
      await updateCategoryBudget(category.id, Number.isFinite(value) && value > 0 ? value : null);
    }
  }

  async function signOut() {
    if (hasSupabaseConfig()) await supabase.auth.signOut();
    setSession(null);
    router.replace("/auth");
  }

  return (
    <Screen title="Settings" subtitle="Sync, categories, and deployment readiness.">
      <View className="gap-3">
        <View>
          <Text variant="titleMedium" className="font-bold">
            {session ? "Offline-first account" : "Local workspace"}
          </Text>
          <Text className="text-muted">{expenses.length} total expenses stored on this device.</Text>
        </View>
        <View className="flex-row gap-3">
          <View className="flex-1 rounded-lg bg-mist p-4">
            <Text className="text-muted">month</Text>
            <Text variant="titleLarge" className="font-bold text-ink">
              {formatMoney(monthTotal)}
            </Text>
          </View>
          <View className="flex-1 rounded-lg bg-mist p-4">
            <Text className="text-muted">budget</Text>
            <Text variant="titleLarge" className="font-bold text-ink">
              {formatMoney(budgetTotal)}
            </Text>
          </View>
        </View>
      </View>

      <View className="gap-3 rounded-lg border border-line bg-white p-4">
        <Text variant="titleMedium">Offline mode</Text>
        <Text className="text-muted">{pendingCount} expenses waiting for cloud sync.</Text>
        <Button mode="contained-tonal" icon="cloud-sync-outline" onPress={syncPending}>
          Sync now
        </Button>
      </View>
      <View className="gap-3 rounded-lg border border-line bg-white p-4">
        <View>
          <Text variant="titleMedium">Monthly budgets</Text>
          <Text className="text-muted">Edit category budgets used by the dashboard and progress bars.</Text>
        </View>
        {categories.map((category) => (
          <View key={category.id} className="gap-2">
            <View className="flex-row items-center gap-3">
              <View className="h-9 w-9 items-center justify-center rounded-full bg-mist">
                <Text className="font-bold text-ink">{category.name.slice(0, 1)}</Text>
              </View>
              <View className="flex-1">
                <Text>{category.name}</Text>
                <Text className="text-muted">
                  spent {formatMoney(monthExpenses.filter((expense) => expense.categoryId === category.id).reduce((sum, expense) => sum + expense.total, 0))}
                </Text>
              </View>
              <TextInput
                dense
                mode="flat"
                keyboardType="decimal-pad"
                placeholder="0"
                value={budgetDrafts[category.id] ?? ""}
                onChangeText={(value) => setBudgetDrafts((drafts) => ({ ...drafts, [category.id]: value.replace(/[^0-9.]/g, "") }))}
                onBlur={() => saveBudget(category.id)}
                left={<TextInput.Affix text="$" />}
                style={{ width: 110, backgroundColor: "#f4f4f4" }}
                underlineColor="#f4f4f4"
              />
            </View>
            {category.budget ? (
              <View className="h-1.5 overflow-hidden rounded-full bg-mist">
                <View
                  className="h-1.5 rounded-full bg-ink"
                  style={{
                    width: `${Math.min(
                      (monthExpenses.filter((expense) => expense.categoryId === category.id).reduce((sum, expense) => sum + expense.total, 0) / category.budget) * 100,
                      100
                    )}%`
                  }}
                />
              </View>
            ) : null}
          </View>
        ))}
        <Button mode="contained" icon="check" onPress={saveAllBudgets}>
          Apply budgets
        </Button>
      </View>
      <View className="gap-2 rounded-lg border border-line bg-white p-4">
        <Text variant="titleMedium">Cloud services</Text>
        <View className="flex-row items-center justify-between">
          <Text>Supabase sync</Text>
          <Text className="text-muted">{hasSupabaseConfig() ? "Ready" : "Offline"}</Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text>Receipt parser</Text>
          <Text className="text-muted">Optional</Text>
        </View>
        <Text className="text-muted">Add cloud keys only when backup, cross-device sync, or server-side parsing becomes part of the product.</Text>
      </View>
      <Button mode="outlined" icon="logout" onPress={signOut}>
        Sign out
      </Button>
    </Screen>
  );
}
