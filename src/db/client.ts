import * as SQLite from "expo-sqlite";
import { drizzle } from "drizzle-orm/expo-sqlite";
import { categories, expenses } from "@/db/schema";

const sqlite = SQLite.openDatabaseSync("expense_tracker.db");

export const db = drizzle(sqlite, { schema: { categories, expenses } });

export function getSqlite() {
  return sqlite;
}
