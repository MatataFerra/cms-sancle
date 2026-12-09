/**
 * Loads the spec §8 sample data (two properties) into the database in DATABASE_URL, owned
 * by an existing user. Meant for the Neon "dev" branch; refuses NODE_ENV=production.
 *
 *   pnpm db:seed you@example.com
 *
 * Sign up first, then seed. Re-running replaces the sample properties. In the app, the
 * dev toolbar's "Restaurar datos de ejemplo" does the same for the signed-in user.
 */
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production") {
  throw new Error("Refusing to seed a production environment.");
}

const email = process.argv
  .slice(2)
  .find((arg) => arg.includes("@"))
  ?.toLowerCase();
if (!email) {
  console.error("Usage: pnpm db:seed <email of an existing user>");
  process.exit(1);
}

const { db } = await import("./client");
const { deleteSampleProperties, insertSampleData } = await import("./sample-data");

const owner = await db.query.user.findFirst({ where: (u, { eq }) => eq(u.email, email) });
if (!owner) {
  console.error(`No user with email ${email}. Sign up in the app first.`);
  process.exit(1);
}

await db.transaction(async (tx) => {
  await deleteSampleProperties(tx, owner.id);
  await insertSampleData(tx, owner.id);
});
console.log(`Sample properties loaded for ${email}.`);
process.exit(0);
