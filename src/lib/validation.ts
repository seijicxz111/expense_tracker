import { z } from "zod";

export const expenseItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, "Item name is required"),
  quantity: z.coerce.number().positive().default(1),
  price: z.coerce.number().nonnegative()
});

export const parsedReceiptSchema = z.object({
  merchant: z.string().min(1).catch("Unknown merchant"),
  date: z.string().min(1).catch(new Date().toISOString().slice(0, 10)),
  total: z.coerce.number().nonnegative().catch(0),
  items: z.array(expenseItemSchema).catch([])
});

export const expenseFormSchema = z.object({
  merchant: z.string().min(1, "Merchant is required"),
  date: z.string().min(1, "Date is required"),
  total: z.coerce.number().positive("Total must be greater than zero"),
  categoryId: z.string().min(1, "Category is required"),
  paymentMethod: z.string().min(1, "Payment method is required").default("cash"),
  notes: z.string().optional(),
  receiptImageUri: z.string().optional().nullable(),
  items: z.array(expenseItemSchema),
  splitCount: z.coerce.number().int().positive().default(1)
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;
