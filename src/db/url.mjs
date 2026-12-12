/**
 * Panodan yapıştırılan veritabanı adresini temizler:
 * - baştaki/sondaki boşlukları, "DATABASE_URL=" önekini, Neon'un "psql '...'" kalıbını ve tırnakları atar,
 * - postgres.js'in sunucuya ayar diye gönderip Neon'un reddettiği libpq'ya özgü channel_binding parametresini çıkarır
 *   (bağlantı sslmode=require ile yine şifreli kalır).
 * @param {string} raw
 * @returns {string}
 */
export function cleanDatabaseUrl(raw) {
  let s = String(raw).trim();
  s = s.replace(/^DATABASE_URL\s*=\s*/i, "");
  s = s.replace(/^psql\s+/i, "");
  s = s.replace(/^['"]|['"]$/g, "").trim();
  try {
    const u = new URL(s);
    u.searchParams.delete("channel_binding");
    return u.toString();
  } catch {
    return s;
  }
}
