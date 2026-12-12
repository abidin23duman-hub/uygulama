// Veritabanı tablolarını drizzle/ klasöründeki migration dosyalarına göre kurar veya günceller.
// Vercel'de her derlemeden önce otomatik çalışır (package.json "vercel-build").
// Daha önce uygulanmış migration'lar atlanır, yani tekrar tekrar çalıştırmak güvenlidir.
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { cleanDatabaseUrl } from "../src/db/url.mjs";

const raw = process.env.DATABASE_URL;
if (!raw?.trim()) {
  if (process.env.VERCEL) {
    console.warn("[migrate] DATABASE_URL tanımlı değil, migration atlandı. Vercel > Settings > Environment Variables bölümünden ekleyin.");
    process.exit(0);
  }
  console.error("[migrate] DATABASE_URL tanımlı değil.");
  process.exit(1);
}

const url = cleanDatabaseUrl(raw);
let parsed;
try {
  parsed = new URL(url);
  if (!/^postgres(ql)?:$/.test(parsed.protocol) || !parsed.hostname) throw new Error("biçim");
} catch {
  console.error(
    "[migrate] DATABASE_URL geçerli bir bağlantı adresi değil. Neon > Connect penceresindeki, " +
      "'postgresql://' ile başlayan adresin tamamını (başında psql ya da tırnak olmadan) yapıştırın.",
  );
  process.exit(1);
}
// Şifre yazdırılmaz; yalnızca nereye bağlanıldığı loglanır.
console.log(`[migrate] Bağlanılıyor: ${parsed.hostname}:${parsed.port || 5432}/${parsed.pathname.slice(1)} (kullanıcı: ${decodeURIComponent(parsed.username) || "-"})`);

const ATTEMPTS = 4;
for (let i = 1; i <= ATTEMPTS; i++) {
  // Neon uykudaki veritabanını uyandırırken ilk bağlantı gecikebilir; birkaç kez denenir.
  const client = postgres(url, { max: 1, connect_timeout: 20, onnotice: () => {} });
  try {
    await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
    console.log("[migrate] Veritabanı güncel.");
    process.exitCode = 0;
    break;
  } catch (err) {
    const code = err?.cause?.code ?? err?.code;
    const retry = i < ATTEMPTS && /CONNECT_TIMEOUT|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|CONNECTION_CLOSED/.test(String(code));
    console.error(`[migrate] Deneme ${i}/${ATTEMPTS} başarısız (${code ?? "hata"}).`);
    if (!retry) {
      console.error("[migrate] Migration başarısız:", err);
      if (/CONNECT_TIMEOUT|ENOTFOUND|EAI_AGAIN/.test(String(code))) {
        console.error(`[migrate] ${parsed.hostname} adresine ulaşılamadı. DATABASE_URL'deki sunucu adını Neon'daki ile karşılaştırın.`);
      }
      process.exitCode = 1;
    } else {
      await new Promise((r) => setTimeout(r, 3000 * i));
    }
  } finally {
    await client.end({ timeout: 5 }).catch(() => {});
  }
}
