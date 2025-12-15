import { getDb } from "../db/connection";
import { seedDefaults } from "./seed";
import { registerProcessEngine } from "./services/processService";

let bootstrapped = false;

export async function bootstrapApp() {
  if (bootstrapped) return;
  bootstrapped = true;
  try {
    const db = await getDb();
    await seedDefaults(db);
    registerProcessEngine();
  } catch (err) {
    console.error("Bootstrap failed", err);
  }
}
