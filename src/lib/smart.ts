import { Category, Expense, ExpenseItem } from "@/types/expense";
import { currentMonthKey, formatMoney } from "@/lib/date";

const categoryKeywords: Record<string, string[]> = {
  food: ["restaurant", "cafe", "coffee", "burger", "pizza", "grocery", "market", "starbucks", "mcdonald", "jollibee", "kfc", "food"],
  transport: ["uber", "grab", "taxi", "bus", "train", "fuel", "gas", "parking", "commute"],
  bills: ["electric", "water", "internet", "phone", "utility", "bill", "rent"],
  school: ["school", "tuition", "book", "campus", "student", "class"],
  shopping: ["mall", "shop", "store", "clothes", "amazon", "shopee", "lazada"],
  health: ["clinic", "pharmacy", "doctor", "hospital", "medicine", "health"],
  subscriptions: ["netflix", "spotify", "icloud", "youtube", "subscription", "prime", "disney"]
};

export const paymentMethods = ["cash", "card", "e-wallet", "bank transfer"] as const;

export function guessCategoryId(merchant: string, items: ExpenseItem[], categories: Category[]) {
  const haystack = [merchant, ...items.map((item) => item.name)].join(" ").toLowerCase();
  const match = Object.entries(categoryKeywords).find(([, keywords]) => keywords.some((keyword) => haystack.includes(keyword)));
  const categoryId = match?.[0] ?? "other";
  return categories.some((category) => category.id === categoryId) ? categoryId : categories[0]?.id ?? "other";
}

export function findDuplicateExpense(expenses: Expense[], values: { merchant: string; date: string; total: number; receiptImageUri?: string | null }, existingId?: string) {
  return expenses.find((expense) => {
    if (expense.id === existingId) return false;
    const sameReceipt = values.receiptImageUri && expense.receiptImageUri === values.receiptImageUri;
    const sameCore = expense.date === values.date && Math.abs(expense.total - values.total) < 0.01;
    const sameMerchant = expense.merchant.trim().toLowerCase() === values.merchant.trim().toLowerCase();
    return Boolean(sameReceipt || (sameCore && sameMerchant));
  });
}

export function getBudgetAlerts(expenses: Expense[], categories: Category[], monthKey = currentMonthKey()) {
  const monthExpenses = expenses.filter((expense) => expense.date.startsWith(monthKey));
  return categories
    .filter((category) => category.budget)
    .map((category) => {
      const spent = monthExpenses.filter((expense) => expense.categoryId === category.id).reduce((sum, expense) => sum + expense.total, 0);
      const ratio = spent / (category.budget || 1);
      return { category, spent, ratio, status: ratio >= 1 ? "over" : ratio >= 0.8 ? "near" : "ok" };
    })
    .filter((alert) => alert.status !== "ok");
}

export function getSpendingInsights(expenses: Expense[], categories: Category[]) {
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - 6);
  const previousStart = new Date(now);
  previousStart.setDate(now.getDate() - 13);

  const inRange = (expense: Expense, start: Date, end: Date) => {
    const date = new Date(expense.date);
    return date >= start && date <= end;
  };

  const thisWeek = expenses.filter((expense) => inRange(expense, weekStart, now));
  const lastWeek = expenses.filter((expense) => inRange(expense, previousStart, weekStart));
  const thisTotal = thisWeek.reduce((sum, expense) => sum + expense.total, 0);
  const lastTotal = lastWeek.reduce((sum, expense) => sum + expense.total, 0);
  const foodCategory = categories.find((category) => category.id === "food");
  const foodThisWeek = foodCategory ? thisWeek.filter((expense) => expense.categoryId === foodCategory.id).reduce((sum, expense) => sum + expense.total, 0) : 0;
  const foodLastWeek = foodCategory ? lastWeek.filter((expense) => expense.categoryId === foodCategory.id).reduce((sum, expense) => sum + expense.total, 0) : 0;

  const insights: string[] = [];
  if (thisTotal || lastTotal) {
    insights.push(`This week is ${thisTotal >= lastTotal ? "up" : "down"} ${formatMoney(Math.abs(thisTotal - lastTotal))} versus last week.`);
  }
  if (foodThisWeek > foodLastWeek && foodThisWeek > 0) {
    insights.push(`Food spending is higher this week by ${formatMoney(foodThisWeek - foodLastWeek)}.`);
  }
  return insights;
}

export function getRecurringExpenses(expenses: Expense[]) {
  const groups = new Map<string, Expense[]>();
  for (const expense of expenses) {
    const key = expense.merchant.trim().toLowerCase();
    groups.set(key, [...(groups.get(key) ?? []), expense]);
  }

  return Array.from(groups.values())
    .filter((group) => group.length >= 2)
    .map((group) => {
      const latest = [...group].sort((a, b) => b.date.localeCompare(a.date))[0];
      const average = group.reduce((sum, expense) => sum + expense.total, 0) / group.length;
      return { merchant: latest.merchant, count: group.length, average, latestDate: latest.date };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
}

export function matchesSmartSearch(expense: Expense, query: string, category?: Category) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  const fields = [
    expense.merchant,
    expense.notes ?? "",
    expense.date,
    String(expense.total),
    expense.paymentMethod,
    category?.name ?? "",
    ...expense.items.map((item) => item.name)
  ];
  return fields.some((field) => field.toLowerCase().includes(normalized));
}

export function buildSpendingSummary(expenses: Expense[], categories: Category[], monthKey = currentMonthKey()) {
  const monthExpenses = expenses.filter((expense) => expense.date.startsWith(monthKey));
  const total = monthExpenses.reduce((sum, expense) => sum + expense.total, 0);
  const topCategory = categories
    .map((category) => ({
      name: category.name,
      value: monthExpenses.filter((expense) => expense.categoryId === category.id).reduce((sum, expense) => sum + expense.total, 0)
    }))
    .sort((a, b) => b.value - a.value)[0];

  if (!monthExpenses.length) return "No spending recorded this month yet.";
  return `This month you spent ${formatMoney(total)} across ${monthExpenses.length} expenses. ${topCategory?.value ? `${topCategory.name} is the biggest category at ${formatMoney(topCategory.value)}.` : ""}`;
}
