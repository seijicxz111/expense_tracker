import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const categories = sqliteTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  color: text("color").notNull(),
  budget: real("budget")
});

export const expenses = sqliteTable("expenses", {
  id: text("id").primaryKey(),
  merchant: text("merchant").notNull(),
  date: text("date").notNull(),
  total: real("total").notNull(),
  categoryId: text("category_id").notNull(),
  paymentMethod: text("payment_method").notNull().default("cash"),
  notes: text("notes"),
  receiptImageUri: text("receipt_image_uri"),
  itemsJson: text("items_json").notNull().default("[]"),
  splitCount: integer("split_count").notNull().default(1),
  syncStatus: text("sync_status", { enum: ["local", "synced", "error"] }).notNull().default("local"),
  remoteId: text("remote_id"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull()
});
