export type ExpenseItem = {
  id: string;
  name: string;
  quantity: number;
  price: number;
};

export type Expense = {
  id: string;
  merchant: string;
  date: string;
  total: number;
  categoryId: string;
  paymentMethod: string;
  notes?: string | null;
  receiptImageUri?: string | null;
  items: ExpenseItem[];
  splitCount: number;
  syncStatus: "local" | "synced" | "error";
  remoteId?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Category = {
  id: string;
  name: string;
  color: string;
  budget?: number | null;
};

export type ParsedReceipt = {
  merchant: string;
  date: string;
  total: number;
  items: ExpenseItem[];
};
