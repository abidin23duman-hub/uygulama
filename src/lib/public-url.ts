/**
 * PUBLIC_URL ortam değişkenini güvenle okur: boşlukları atar, "https://" unutulmuşsa ekler,
 * sondaki "/" işaretlerini kaldırır. Geçersizse undefined döner (çağıran taraf istekteki adresi kullanır).
 */
export function publicUrl(): string | undefined {
  let raw = process.env.PUBLIC_URL?.trim();
  if (!raw) return undefined;
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
  try {
    const u = new URL(raw);
    return `${u.protocol}//${u.host}${u.pathname}`.replace(/\/+$/, "");
  } catch {
    return undefined;
  }
}
