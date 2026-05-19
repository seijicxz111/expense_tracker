import { Platform } from "react-native";
import { create } from "zustand";
import { createId } from "@/lib/id";
import { supabase, hasSupabaseConfig } from "@/lib/supabase";
import { Expense, Category } from "@/types/expense";
import { ExpenseFormValues } from "@/lib/validation";
import { defaultCategories } from "@/store/defaults";

declare const require: (name: string) => any;

type ExpenseState = {
  expenses: Expense[];
  categories: Category[];
  hydrated: boolean;
  load: () => Promise<void>;
  saveExpense: (values: ExpenseFormValues, existingId?: string) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  updateCategoryBudget: (id: string, budget: number | null) => Promise<void>;
  syncPending: () => Promise<void>;
};

type ExpenseRow = {
  id: string;
  merchant: string;
  date: string;
  total: number;
  categoryId: string;
  paymentMethod?: string | null;
  notes: string | null;
  receiptImageUri: string | null;
  itemsJson: string;
  splitCount?: number | null;
  syncStatus: "local" | "synced" | "error";
  remoteId: string | null;
  createdAt: string;
  updatedAt: string;
};

let webExpenses: Expense[] = [];
let webCategories: Category[] = defaultCategories;

function rowToExpense(row: ExpenseRow): Expense {
  return {
    id: row.id,
    merchant: row.merchant,
    date: row.date,
    total: row.total,
    categoryId: row.categoryId,
    paymentMethod: row.paymentMethod ?? "cash",
    notes: row.notes,
    receiptImageUri: row.receiptImageUri,
    items: JSON.parse(row.itemsJson || "[]"),
    splitCount: row.splitCount ?? 1,
    syncStatus: row.syncStatus,
    remoteId: row.remoteId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}

function getNativeDb() {
  const { desc, eq } = require("drizzle-orm");
  const { db } = require("@/db/client");
  const { categories: categoriesTable, expenses: expensesTable } = require("@/db/schema");
  return { db, desc, eq, categoriesTable, expensesTable };
}

export const useExpenseStore = create<ExpenseState>((set, get) => ({
  expenses: [],
  categories: [],
  hydrated: false,

  load: async () => {
    if (Platform.OS === "web") {
      set({
        expenses: webExpenses.sort((a, b) => b.date.localeCompare(a.date)),
        categories: webCategories,
        hydrated: true
      });
      return;
    }

    const { db, desc, categoriesTable, expensesTable } = getNativeDb();
    const [expenseRows, categoryRows] = await Promise.all([
      db.select().from(expensesTable).orderBy(desc(expensesTable.date)),
      db.select().from(categoriesTable)
    ]);
    set({
      expenses: expenseRows.map(rowToExpense),
      categories: categoryRows,
      hydrated: true
    });
  },

  saveExpense: async (values, existingId) => {
    const now = new Date().toISOString();
    const current = existingId ? get().expenses.find((expense) => expense.id === existingId) : undefined;
    const id = existingId ?? createId("exp");
    const payload = {
      id,
      merchant: values.merchant.trim(),
      date: values.date,
      total: values.total,
      categoryId: values.categoryId,
      paymentMethod: values.paymentMethod,
      notes: values.notes?.trim() || null,
      receiptImageUri: values.receiptImageUri ?? null,
      itemsJson: JSON.stringify(values.items),
      splitCount: values.splitCount,
      syncStatus: "local" as const,
      remoteId: current?.remoteId ?? null,
      createdAt: current?.createdAt ?? now,
      updatedAt: now
    };

    if (Platform.OS === "web") {
      const expense = rowToExpense(payload);
      webExpenses = [expense, ...webExpenses.filter((entry) => entry.id !== id)];
      await get().load();
      return;
    }

    const { db, expensesTable } = getNativeDb();
    await db.insert(expensesTable).values(payload).onConflictDoUpdate({
      target: expensesTable.id,
      set: payload
    });
    await get().load();
  },

  deleteExpense: async (id) => {
    if (Platform.OS === "web") {
      webExpenses = webExpenses.filter((expense) => expense.id !== id);
      await get().load();
      return;
    }

    const { db, eq, expensesTable } = getNativeDb();
    await db.delete(expensesTable).where(eq(expensesTable.id, id));
    await get().load();
  },

  updateCategoryBudget: async (id, budget) => {
    const normalizedBudget = budget && budget > 0 ? budget : null;

    if (Platform.OS === "web") {
      webCategories = webCategories.map((category) => (category.id === id ? { ...category, budget: normalizedBudget } : category));
      await get().load();
      return;
    }

    const { db, eq, categoriesTable } = getNativeDb();
    await db.update(categoriesTable).set({ budget: normalizedBudget }).where(eq(categoriesTable.id, id));
    await get().load();
  },

  syncPending: async () => {
    if (!hasSupabaseConfig()) return;
    const pending = get().expenses.filter((expense) => expense.syncStatus !== "synced");

    for (const expense of pending) {
      const { data, error } = await supabase
        .from("expenses")
        .upsert(
          {
            id: expense.remoteId ?? undefined,
            local_id: expense.id,
            merchant: expense.merchant,
            spent_at: expense.date,
            total: expense.total,
            category_id: expense.categoryId,
            payment_method: expense.paymentMethod,
            notes: expense.notes,
            items: expense.items,
            split_count: expense.splitCount,
            updated_at: expense.updatedAt
          },
          { onConflict: "local_id" }
        )
        .select("id")
        .single();

      const syncStatus = error ? "error" : "synced";
      const remoteId = data?.id ?? expense.remoteId ?? null;

      if (Platform.OS === "web") {
        webExpenses = webExpenses.map((entry) => (entry.id === expense.id ? { ...entry, syncStatus, remoteId } : entry));
      } else {
        const { db, eq, expensesTable } = getNativeDb();
        await db.update(expensesTable).set({ syncStatus, remoteId }).where(eq(expensesTable.id, expense.id));
      }
    }
    await get().load();
  }
}));
