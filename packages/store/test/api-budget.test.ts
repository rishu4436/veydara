import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { PgStore } from "../src";
import { apiBudgets } from "../src/schema";

it("allocates one shared quota across adapters and resets old counters without accumulating rows", async () => {
  const engine = new PGlite();
  try {
    const left = drizzle(engine);
    const right = drizzle(engine);
    await migrate(left, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
    const a = new PgStore(left, "fixture A");
    const b = new PgStore(right, "fixture B");
    await left.insert(apiBudgets).values({ route: "demo", slot: 11, minute: 0, hits: 9 });
    const decisions = await Promise.all(Array.from({ length: 8 }, (_, i) => (i % 2 ? a : b).takeApiBudget("demo", 11, 3)));
    expect(decisions.filter(Boolean)).toHaveLength(3);
    expect(await b.takeApiBudget("demo", 11, 3)).toBe(false);
    expect(await a.takeApiBudget("demo", 12, 3)).toBe(true);
    expect(await a.takeApiBudget("separate-route", 11, 3)).toBe(true);
    expect(await left.select().from(apiBudgets)).toHaveLength(3);
  } finally {
    await engine.close();
  }
});
