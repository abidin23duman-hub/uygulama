// Veritabanı tablolarını drizzle/ klasöründeki migration dosyalarına göre kurar veya günceller.
// Vercel'de her derlemeden önce otomatik çalışır (package.json "vercel-build").
// Daha önce uygulanmış migration'lar atlanır, yani tekrar tekrar çalıştırmak güvenlidir.
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  if (process.env.VERCEL) {
    console.warn("[migrate] DATABASE_URL tanımlı değil, migration atlandı. Vercel > Settings > Environment Variables bölümünden ekleyin.");
    process.exit(0);
  }
  console.error("[migrate] DATABASE_URL tanımlı değil.");
  process.exit(1);
}

const client = postgres(url, { max: 1, onnotice: () => {} });
try {
  await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  console.log("[migrate] Veritabanı güncel.");
} catch (err) {
  console.error("[migrate] Migration başarısız:", err);
  process.exitCode = 1;
} finally {
  await client.end({ timeout: 5 });
}
