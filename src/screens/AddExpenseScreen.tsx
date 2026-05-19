import { router } from "expo-router";
import { View } from "react-native";
import { Button, Text } from "react-native-paper";
import { Screen } from "@/components/Screen";
import { ExpenseForm } from "@/components/ExpenseForm";
import { currentMonthKey, formatMoney } from "@/lib/date";
import { useExpenseStore } from "@/store/expenses";

export function AddExpenseScreen() {
  const expenses = useExpenseStore((state) => state.expenses);
  const monthKey = currentMonthKey();
  const monthExpenses = expenses.filter((expense) => expense.date.startsWith(monthKey));
  const monthTotal = monthExpenses.reduce((sum, expense) => sum + expense.total, 0);

  return (
    <Screen title="Add Expense" subtitle="Log a purchase manually and keep it available offline.">
      <View className="gap-3 rounded-lg bg-mist p-4">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-muted">this month</Text>
            <Text variant="headlineSmall" className="font-bold text-ink">
              {formatMoney(monthTotal)}
            </Text>
          </View>
          <View className="items-end">
            <Text className="text-muted">entries</Text>
            <Text variant="headlineSmall" className="font-bold text-ink">
              {monthExpenses.length}
            </Text>
          </View>
        </View>
        <View className="flex-row gap-3">
          <Button className="flex-1" mode="outlined" icon="receipt-text-outline" onPress={() => router.push("/(tabs)/scan")}>
            Scan
          </Button>
          <Button className="flex-1" mode="outlined" icon="history" onPress={() => router.push("/(tabs)/history")}>
            History
          </Button>
        </View>
      </View>
      <ExpenseForm />
    </Screen>
  );
}
