/**
 * Seeds the database in DATABASE_URL with the spec §8 sample data (two properties).
 * Meant for the Neon "dev" branch; refuses to run when NODE_ENV=production.
 *
 *   pnpm db:seed            # inserts if the sample property doesn't exist yet
 *   pnpm db:seed --reset    # wipes the sample owner's properties first
 */
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

if (process.env.NODE_ENV === "production") {
  throw new Error("Refusing to seed with NODE_ENV=production.");
}

const { db } = await import("./client");
const { insertSampleData, deleteOwnedProperties } = await import("./sample-data");
const { SEED_USER } = await import("../data/seed");

const reset = process.argv.includes("--reset");

await db.transaction(async (tx) => {
  if (reset) await deleteOwnedProperties(tx, SEED_USER.id);
  const existing = await tx.query.property.findFirst({
    where: (p, { eq }) => eq(p.slug, "duplex-san-clemente"),
  });
  if (existing) {
    console.log("Sample data already present — use --reset to reload it.");
    return;
  }
  await insertSampleData(tx);
  console.log("Seeded the sample properties.");
});

process.exit(0);
