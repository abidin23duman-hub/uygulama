// Veritabanı tablolarını drizzle/ klasöründeki migration dosyalarına göre kurar veya günceller.
// Vercel'de her derlemeden önce otomatik çalışır (package.json "vercel-build").
// Daha önce uygulanmış migration'lar atlanır, yani tekrar tekrar çalıştırmak güvenlidir.
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

// postgres.js, libpq'ya özgü channel_binding parametresini sunucuya ayar olarak gönderir ve Neon bunu reddeder;
// Neon'un varsayılan bağlantı adresinde bu parametre bulunduğu için çıkarılır (TLS sslmode ile yine zorunlu kalır).
function cleanUrl(raw) {
  try {
    const u = new URL(raw);
    u.searchParams.delete("channel_binding");
    return u.toString();
  } catch {
    return raw;
  }
}

const url = process.env.DATABASE_URL && cleanUrl(process.env.DATABASE_URL);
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
