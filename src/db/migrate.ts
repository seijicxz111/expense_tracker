import { Platform } from "react-native";
import { defaultCategories } from "@/store/defaults";

declare const require: (name: string) => any;

export async function migrateDatabase() {
  if (Platform.OS === "web") {
    return;
  }

  const { getSqlite } = require("@/db/client");
  const sqlite = getSqlite();

  await sqlite.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      budget REAL
    );
    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY NOT NULL,
      merchant TEXT NOT NULL,
      date TEXT NOT NULL,
      total REAL NOT NULL,
      category_id TEXT NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'cash',
      notes TEXT,
      receipt_image_uri TEXT,
      items_json TEXT NOT NULL DEFAULT '[]',
      split_count INTEGER NOT NULL DEFAULT 1,
      sync_status TEXT NOT NULL DEFAULT 'local',
      remote_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  await sqlite.execAsync(`
    ALTER TABLE expenses ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'cash';
  `).catch(() => undefined);

  await sqlite.execAsync(`
    ALTER TABLE expenses ADD COLUMN split_count INTEGER NOT NULL DEFAULT 1;
  `).catch(() => undefined);

  for (const category of defaultCategories) {
    await sqlite.runAsync(
      "INSERT OR IGNORE INTO categories (id, name, color, budget) VALUES (?, ?, ?, ?)",
      category.id,
      category.name,
      category.color,
      category.budget ?? null
    );
  }
}
