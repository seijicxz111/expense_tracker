import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { Button, Chip, HelperText, IconButton, Text, TextInput } from "react-native-paper";
import { createId } from "@/lib/id";
import { findDuplicateExpense, getBudgetAlerts, guessCategoryId, paymentMethods } from "@/lib/smart";
import { expenseFormSchema, ExpenseFormValues } from "@/lib/validation";
import { useExpenseStore } from "@/store/expenses";
import { Expense, ExpenseItem } from "@/types/expense";

type ExpenseFormProps = {
  initial?: Partial<Expense>;
  submitLabel?: string;
  onSaved?: () => void;
};

export function ExpenseForm({ initial, submitLabel = "Save expense", onSaved }: ExpenseFormProps) {
  const categories = useExpenseStore((state) => state.categories);
  const expenses = useExpenseStore((state) => state.expenses);
  const saveExpense = useExpenseStore((state) => state.saveExpense);
  const firstCategory = categories[0]?.id ?? "other";
  const [merchant, setMerchant] = useState(initial?.merchant ?? "");
  const [date, setDate] = useState(initial?.date ?? new Date().toISOString().slice(0, 10));
  const [total, setTotal] = useState(String(initial?.total ?? ""));
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? firstCategory);
  const [categoryTouched, setCategoryTouched] = useState(Boolean(initial?.categoryId));
  const [paymentMethod, setPaymentMethod] = useState(initial?.paymentMethod ?? "cash");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [items, setItems] = useState<ExpenseItem[]>(initial?.items ?? []);
  const [splitCount, setSplitCount] = useState(String(initial?.splitCount ?? 1));
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const computedTotal = useMemo(() => items.reduce((sum, item) => sum + item.price * item.quantity, 0), [items]);
  const numericTotal = Number(total || computedTotal);
  const duplicate = findDuplicateExpense(expenses, { merchant, date, total: numericTotal, receiptImageUri: initial?.receiptImageUri }, initial?.id);
  const selectedCategory = categories.find((category) => category.id === categoryId);
  const budgetAlert = getBudgetAlerts(
    [
      ...expenses.filter((expense) => expense.id !== initial?.id),
      {
        id: initial?.id ?? "draft",
        merchant,
        date,
        total: Number.isFinite(numericTotal) ? numericTotal : 0,
        categoryId,
        paymentMethod,
        notes,
        receiptImageUri: initial?.receiptImageUri ?? null,
        items,
        splitCount: Number(splitCount || 1),
        syncStatus: "local",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ],
    categories
  ).find((alert) => alert.category.id === categoryId);
  const inputStyle = { backgroundColor: "#f4f4f4" };
  const underlineColor = "#f4f4f4";

  function addItem() {
    setItems((current) => [...current, { id: createId("item"), name: "", quantity: 1, price: 0 }]);
  }

  function removeItem(index: number) {
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  useEffect(() => {
    if (categoryTouched || !categories.length) return;
    setCategoryId(guessCategoryId(merchant, items, categories));
  }, [categories, categoryTouched, items, merchant]);

  useEffect(() => {
    if (duplicate) {
      setWarning(`Possible duplicate: ${duplicate.merchant} on ${duplicate.date}.`);
      return;
    }
    if (budgetAlert) {
      setWarning(`${selectedCategory?.name ?? "This category"} is ${budgetAlert.status === "over" ? "over" : "near"} budget.`);
      return;
    }
    setWarning(null);
  }, [budgetAlert, duplicate, selectedCategory?.name]);

  async function submit() {
    const payload: ExpenseFormValues = {
      merchant,
      date,
      total: Number(total || computedTotal),
      categoryId,
      paymentMethod,
      notes,
      receiptImageUri: initial?.receiptImageUri,
      items: items.filter((item) => item.name.trim()),
      splitCount: Number(splitCount || 1)
    };

    const result = expenseFormSchema.safeParse(payload);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Check the expense details");
      return;
    }

    await saveExpense(result.data, initial?.id);
    onSaved?.();
    if (!initial?.id) {
      setMerchant("");
      setTotal("");
      setNotes("");
      setItems([]);
    }
  }

  return (
    <View className="gap-5">
      <View className="gap-3">
        <TextInput label="Merchant" value={merchant} onChangeText={setMerchant} mode="flat" style={inputStyle} underlineColor={underlineColor} />
        <View className="flex-row gap-3">
          <TextInput className="flex-1" label="Date" value={date} onChangeText={setDate} mode="flat" style={inputStyle} underlineColor={underlineColor} />
          <TextInput className="flex-1" label="Total" value={total} onChangeText={setTotal} mode="flat" style={inputStyle} underlineColor={underlineColor} keyboardType="decimal-pad" />
        </View>
        <TextInput label="Notes" value={notes} onChangeText={setNotes} mode="flat" style={inputStyle} underlineColor={underlineColor} multiline />
      </View>

      <View className="gap-2">
        <Text variant="titleSmall">Category</Text>
        <View className="flex-row flex-wrap gap-2">
          {categories.map((category) => (
            <Chip
              key={category.id}
              selected={categoryId === category.id}
              onPress={() => {
                setCategoryTouched(true);
                setCategoryId(category.id);
              }}
              textStyle={{ color: categoryId === category.id ? "#ffffff" : "#050505" }}
              style={{ backgroundColor: categoryId === category.id ? "#050505" : "#f4f4f4", borderColor: "#e8e8e8" }}
            >
              {category.name}
            </Chip>
          ))}
        </View>
      </View>

      <View className="gap-2">
        <Text variant="titleSmall">Payment</Text>
        <View className="flex-row flex-wrap gap-2">
          {paymentMethods.map((method) => (
            <Chip
              key={method}
              selected={paymentMethod === method}
              onPress={() => setPaymentMethod(method)}
              textStyle={{ color: paymentMethod === method ? "#ffffff" : "#050505" }}
              style={{ backgroundColor: paymentMethod === method ? "#050505" : "#f4f4f4" }}
            >
              {method}
            </Chip>
          ))}
        </View>
      </View>

      <View className="gap-2 rounded-lg bg-mist p-3">
        <View className="flex-row items-center gap-3">
          <TextInput
            className="flex-1"
            label="Split people"
            value={splitCount}
            onChangeText={(value) => setSplitCount(value.replace(/[^0-9]/g, ""))}
            mode="flat"
            keyboardType="number-pad"
            style={{ backgroundColor: "#ffffff" }}
            underlineColor="#ffffff"
          />
          <View className="flex-1">
            <Text className="text-muted">each pays</Text>
            <Text variant="titleMedium" className="font-bold text-ink">
              {(numericTotal / Math.max(Number(splitCount || 1), 1)).toFixed(2)}
            </Text>
          </View>
        </View>
      </View>

      <View className="gap-3">
        <View className="flex-row items-center justify-between">
          <Text variant="titleSmall" className="font-bold">
            Items
          </Text>
          <Button mode="text" icon="plus" onPress={addItem}>
            Add item
          </Button>
        </View>
        {items.map((item, index) => (
          <View key={item.id} className="gap-2 rounded-lg bg-mist p-3">
            <View className="flex-row items-center gap-2">
              <TextInput
                className="flex-1"
                label="Item"
                value={item.name}
                onChangeText={(value) => setItems((rows) => rows.map((row, i) => (i === index ? { ...row, name: value } : row)))}
                mode="flat"
                style={{ backgroundColor: "#ffffff" }}
                underlineColor="#ffffff"
              />
              <IconButton icon="close" size={18} onPress={() => removeItem(index)} />
            </View>
            <View className="flex-row gap-2">
              <TextInput
                className="flex-1"
                label="Qty"
                value={String(item.quantity)}
                keyboardType="decimal-pad"
                onChangeText={(value) => setItems((rows) => rows.map((row, i) => (i === index ? { ...row, quantity: Number(value || 0) } : row)))}
                mode="flat"
                style={{ backgroundColor: "#ffffff" }}
                underlineColor="#ffffff"
              />
              <TextInput
                className="flex-1"
                label="Price"
                value={String(item.price)}
                keyboardType="decimal-pad"
                onChangeText={(value) => setItems((rows) => rows.map((row, i) => (i === index ? { ...row, price: Number(value || 0) } : row)))}
                mode="flat"
                style={{ backgroundColor: "#ffffff" }}
                underlineColor="#ffffff"
              />
            </View>
          </View>
        ))}
        {items.length ? <Text className="text-muted">Item total: {computedTotal.toFixed(2)}</Text> : null}
      </View>

      {warning ? <HelperText type="info">{warning}</HelperText> : null}
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <Button mode="contained" icon="content-save-outline" onPress={submit}>
        {submitLabel}
      </Button>
    </View>
  );
}
