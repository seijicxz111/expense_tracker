import { useMemo } from "react";
import { Platform, View } from "react-native";
import { router } from "expo-router";
import { LineChart } from "react-native-gifted-charts";
import { Button, IconButton, Text } from "react-native-paper";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { Screen } from "@/components/Screen";
import { currentMonthKey, formatMoney } from "@/lib/date";
import { buildSpendingSummary, getBudgetAlerts, getRecurringExpenses, getSpendingInsights } from "@/lib/smart";
import { useExpenseStore } from "@/store/expenses";

export function DashboardScreen() {
  const expenses = useExpenseStore((state) => state.expenses);
  const categories = useExpenseStore((state) => state.categories);
  const syncPending = useExpenseStore((state) => state.syncPending);
  const monthKey = currentMonthKey();

  const stats = useMemo(() => {
    const monthExpenses = expenses.filter((expense) => expense.date.startsWith(monthKey));
    const total = monthExpenses.reduce((sum, expense) => sum + expense.total, 0);
    const byCategory = categories.map((category) => {
      const value = monthExpenses.filter((expense) => expense.categoryId === category.id).reduce((sum, expense) => sum + expense.total, 0);
      return { ...category, value };
    });
    const leak = byCategory
      .filter((category) => category.budget && category.value > category.budget * 0.8)
      .sort((a, b) => b.value / (b.budget || 1) - a.value / (a.budget || 1))[0];

    const recentExpenses = monthExpenses.slice(0, 5);
    const average = monthExpenses.length ? total / monthExpenses.length : 0;
    const topCategory = byCategory.filter((category) => category.value > 0).sort((a, b) => b.value - a.value)[0];
    const budgetTotal = categories.reduce((sum, category) => sum + (category.budget ?? 0), 0);
    const budgetLeft = Math.max(budgetTotal - total, 0);
    const today = new Date();
    const currentDay = today.getDate();
    const trendDays = Array.from(new Set([1, Math.max(1, Math.round(currentDay * 0.25)), Math.max(1, Math.round(currentDay * 0.5)), Math.max(1, Math.round(currentDay * 0.75)), currentDay]));
    const trend = trendDays.map((day) => {
      const value = monthExpenses
        .filter((expense) => {
          const expenseDay = Number(expense.date.slice(8, 10));
          return Number.isFinite(expenseDay) && expenseDay <= day;
        })
        .reduce((sum, expense) => sum + expense.total, 0);

      return {
        value,
        label: String(day)
      };
    });
    const spendingDays = new Set(monthExpenses.map((expense) => expense.date)).size;
    const trendHasShape = spendingDays > 1;
    const alerts = getBudgetAlerts(expenses, categories, monthKey);
    const insights = getSpendingInsights(expenses, categories);
    const recurring = getRecurringExpenses(expenses);
    const summary = buildSpendingSummary(expenses, categories, monthKey);

    return { monthExpenses, total, byCategory, leak, recentExpenses, trend, trendHasShape, average, topCategory, budgetTotal, budgetLeft, alerts, insights, recurring, summary };
  }, [categories, expenses, monthKey]);

  return (
    <Screen title="Dashboard" subtitle={`${monthKey} spending overview`}>
      <View className="items-center gap-4 bg-white py-4">
        <View className="flex-row items-center gap-3">
          <View className="rounded-full border border-ink px-4 py-2">
            <Text className="text-ink">this month</Text>
          </View>
          <IconButton icon="magnify" mode="outlined" size={22} onPress={() => router.push("/(tabs)/history")} />
        </View>
        <Text variant="displaySmall" className="font-bold text-ink">
          {formatMoney(stats.total)}
        </Text>
        <View className="h-44 w-full items-center justify-center">
          {stats.trendHasShape ? (
            <LineChart
              areaChart
              curved
              data={stats.trend}
              height={140}
              width={300}
              color="#050505"
              thickness={4}
              startFillColor="#f1f1f1"
              endFillColor="#ffffff"
              startOpacity={0.9}
              endOpacity={0.1}
              hideDataPoints={Platform.OS === "web"}
              dataPointsColor="#ffffff"
              dataPointsRadius={7}
              yAxisThickness={0}
              xAxisThickness={0}
              hideYAxisText
              rulesType="solid"
              rulesColor="#ffffff"
              xAxisLabelTextStyle={{ color: "#8c8c8c", fontSize: 12 }}
            />
          ) : (
            <View className="w-full max-w-sm items-center gap-3 px-6">
              <View className="h-1 w-64 max-w-full rounded-full bg-ink" />
              <Text className="text-center text-muted">Add expenses on another day to build a monthly trend.</Text>
            </View>
          )}
        </View>
        <Text className="text-muted">{stats.monthExpenses.length} expenses saved locally</Text>
      </View>

      <View className="flex-row gap-3">
        <View className="flex-1 rounded-lg bg-mist p-4">
          <Text className="text-muted">avg spend</Text>
          <Text variant="titleLarge" className="font-bold text-ink">
            {formatMoney(stats.average)}
          </Text>
        </View>
        <View className="flex-1 rounded-lg bg-mist p-4">
          <Text className="text-muted">budget left</Text>
          <Text variant="titleLarge" className="font-bold text-ink">
            {formatMoney(stats.budgetLeft)}
          </Text>
        </View>
      </View>

      <View className="gap-2 rounded-lg bg-mist p-4">
        <Text variant="titleMedium" className="font-bold">
          AI summary
        </Text>
        <Text className="text-muted">{stats.summary}</Text>
      </View>

      <View className="gap-2 rounded-lg bg-mist p-4">
        <Text variant="titleMedium" className="font-bold">
          Budget alerts
        </Text>
        {stats.alerts.length ? (
          stats.alerts.slice(0, 2).map((alert) => (
            <Text key={alert.category.id} className="text-muted">
              {alert.category.name} is {alert.status === "over" ? "over" : "near"} budget at {formatMoney(alert.spent)}.
            </Text>
          ))
        ) : (
          <Text className="text-muted">
            {stats.topCategory ? `${stats.topCategory.name} is your largest category at ${formatMoney(stats.topCategory.value)}.` : "No category is over 80% of its monthly budget."}
          </Text>
        )}
      </View>

      <View className="gap-3">
        <Text variant="titleMedium" className="font-bold">
          Smart insights
        </Text>
        {stats.insights.length ? stats.insights.map((insight) => <Text key={insight} className="text-muted">{insight}</Text>) : <Text className="text-muted">Add more expenses to compare week-over-week patterns.</Text>}
        {stats.recurring.length ? (
          <View className="gap-2 rounded-lg bg-mist p-3">
            <Text className="font-bold text-ink">Recurring candidates</Text>
            {stats.recurring.map((entry) => (
              <Text key={entry.merchant} className="text-muted">
                {entry.merchant} appears {entry.count} times, averaging {formatMoney(entry.average)}.
              </Text>
            ))}
          </View>
        ) : null}
      </View>

      <View className="gap-3">
        <View className="flex-row items-center justify-between">
          <Text variant="titleMedium" className="font-bold">
            Categories
          </Text>
          <Text className="text-muted">{stats.byCategory.filter((category) => category.value > 0).length} active</Text>
        </View>
        {stats.byCategory.slice(0, 4).map((category) => {
          const budget = category.budget ?? 0;
          const progress = budget ? Math.min(category.value / budget, 1) : 0;
          return (
            <View key={category.id} className="gap-2">
              <View className="flex-row items-center justify-between">
                <Text>{category.name}</Text>
                <Text className="text-muted">{formatMoney(category.value)}</Text>
              </View>
              <View className="h-2 overflow-hidden rounded-full bg-mist">
                <View className="h-2 rounded-full bg-ink" style={{ width: `${Math.max(progress * 100, category.value > 0 ? 8 : 0)}%` }} />
              </View>
            </View>
          );
        })}
      </View>

      <View className="gap-3">
        <View className="flex-row items-center justify-between">
          <Text variant="titleMedium" className="font-bold">
            Recent
          </Text>
          <Text className="text-muted">today</Text>
        </View>
        {stats.recentExpenses.length ? (
          stats.recentExpenses.map((expense) => {
            const category = categories.find((entry) => entry.id === expense.categoryId);
            return (
              <AnimatedPressable key={expense.id} scaleTo={0.98} onPress={() => router.push("/(tabs)/history")}>
                <View className="flex-row items-center justify-between border-b border-line py-3">
                  <View className="flex-row items-center gap-3">
                    <View className="h-10 w-10 items-center justify-center rounded-full bg-mist">
                      <Text className="font-bold text-ink">{(category?.name ?? "Other").slice(0, 1)}</Text>
                    </View>
                    <View>
                      <Text variant="titleMedium">{category?.name ?? "Other"}</Text>
                      <Text className="text-muted">{expense.merchant}</Text>
                    </View>
                  </View>
                  <Text variant="titleMedium">-{formatMoney(expense.total)}</Text>
                </View>
              </AnimatedPressable>
            );
          })
        ) : (
          <Text className="text-muted">No expenses this month.</Text>
        )}
      </View>

      <Button mode="outlined" icon="cloud-sync-outline" onPress={syncPending}>
        Sync pending expenses
      </Button>
    </Screen>
  );
}
