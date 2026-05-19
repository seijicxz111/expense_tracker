declare module "expo-sqlite" {
  export type SQLiteDatabase = {
    execAsync(source: string): Promise<void>;
    runAsync(source: string, ...params: unknown[]): Promise<unknown>;
  };

  export function openDatabaseSync(name: string): SQLiteDatabase;
}
