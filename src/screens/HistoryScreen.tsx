import { useMemo, useState } from "react";
import { FlatList, View } from "react-native";
import { Chip, Searchbar, Text } from "react-native-paper";
import { Screen } from "@/components/Screen";
import { formatDate, formatMoney } from "@/lib/date";
import { matchesSmartSearch } from "@/lib/smart";
import { useExpenseStore } from "@/store/expenses";

export function HistoryScreen() {
  const expenses = useExpenseStore((state) => state.expenses);
  const categories = useExpenseStore((state) => state.categories);
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return expenses.filter((expense) => {
      const category = categories.find((entry) => entry.id === expense.categoryId);
      const matchesSearch = matchesSmartSearch(expense, normalized, category);
      const matchesCategory = !categoryId || expense.categoryId === categoryId;
      return matchesSearch && matchesCategory;
    });
  }, [categories, categoryId, expenses, query]);
  const total = filtered.reduce((sum, expense) => sum + expense.total, 0);
  const pending = filtered.filter((expense) => expense.syncStatus !== "synced").length;

  return (
    <Screen title="History" subtitle="Search and filter saved expenses." scroll={false}>
      <View className="gap-3 px-4">
        <View className="flex-row gap-3">
          <View className="flex-1 rounded-lg bg-mist p-4">
            <Text className="text-muted">shown</Text>
            <Text variant="titleLarge" className="font-bold text-ink">
              {filtered.length}
            </Text>
          </View>
          <View className="flex-1 rounded-lg bg-mist p-4">
            <Text className="text-muted">total</Text>
            <Text variant="titleLarge" className="font-bold text-ink">
              {formatMoney(total)}
            </Text>
          </View>
          <View className="flex-1 rounded-lg bg-mist p-4">
            <Text className="text-muted">sync</Text>
            <Text variant="titleLarge" className="font-bold text-ink">
              {pending}
            </Text>
          </View>
        </View>
        <Searchbar placeholder="Search merchant or notes" value={query} onChangeText={setQuery} style={{ backgroundColor: "#f4f4f4", borderRadius: 999 }} />
        <View className="flex-row flex-wrap gap-2">
          <Chip selected={!categoryId} onPress={() => setCategoryId(null)} textStyle={{ color: !categoryId ? "#ffffff" : "#050505" }} style={{ backgroundColor: !categoryId ? "#050505" : "#f4f4f4" }}>
            All
          </Chip>
          {categories.map((category) => (
            <Chip
              key={category.id}
              selected={categoryId === category.id}
              onPress={() => setCategoryId(category.id)}
              textStyle={{ color: categoryId === category.id ? "#ffffff" : "#050505" }}
              style={{ backgroundColor: categoryId === category.id ? "#050505" : "#f4f4f4" }}
            >
              {category.name}
            </Chip>
          ))}
        </View>
      </View>
      <FlatList
        contentContainerStyle={{ gap: 10, padding: 16, paddingBottom: 32 }}
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const category = categories.find((entry) => entry.id === item.categoryId);
          return (
            <View className="rounded-lg border border-line bg-white p-4">
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                  <Text variant="titleMedium">{item.merchant}</Text>
                  <Text className="text-muted">{formatDate(item.date)} - {category?.name ?? "Uncategorized"} - {item.paymentMethod}</Text>
                  {item.items.length ? <Text className="text-muted">{item.items.map((entry) => entry.name).slice(0, 2).join(", ")}</Text> : null}
                </View>
                <View className="items-end">
                  <Text variant="titleMedium">{formatMoney(item.total)}</Text>
                  {item.splitCount > 1 ? <Text className="text-muted">{formatMoney(item.total / item.splitCount)} each</Text> : null}
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View className="items-center gap-2 rounded-lg bg-mist p-6">
            <Text variant="titleMedium" className="font-bold">
              No matching expenses
            </Text>
            <Text className="text-center text-muted">Try another search term or clear the category filter.</Text>
          </View>
        }
      />
    </Screen>
  );
}
