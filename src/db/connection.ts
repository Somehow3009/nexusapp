import Database from "@tauri-apps/plugin-sql";
import { runMigrations } from "./migrations";

let dbPromise: Promise<Database> | null = null;

export async function getDb(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const instance = await Database.load("sqlite:nexus.sqlite");
      await runMigrations(instance);
      return instance;
    })();
  }
  return dbPromise;
}
