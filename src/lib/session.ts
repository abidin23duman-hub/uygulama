import { createHash } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "pusula_oturum";
export const SESSION_DAYS = 7;

export type SessionPayload = { uid: string; tid: string };

let cachedKey: Uint8Array | undefined;
let warned = false;

/** Panodan yapıştırırken gelen boşluk ve tırnakları atar. */
const clean = (v: string | undefined) => (v ?? "").trim().replace(/^['"]|['"]$/g, "").trim();

/**
 * Oturum imzalama anahtarı.
 * - SESSION_SECRET 32+ karakterse doğrudan kullanılır.
 * - Daha kısa ama 16+ karakterse SHA-256 ile 32 bayta genişletilir.
 * - Hiç yoksa ya da çok kısaysa, üretimde girişin kilitlenmemesi için yalnızca sunucuda bulunan
 *   DATABASE_URL'den (veritabanı şifresini içerir) türetilir ve logda uyarı verilir. Değer hiçbir zaman loglanmaz.
 */
function secret(): Uint8Array {
  if (cachedKey) return cachedKey;
  const s = clean(process.env.SESSION_SECRET);
  if (s.length >= 32) return (cachedKey = new TextEncoder().encode(s));
  if (s.length >= 16) return (cachedKey = new Uint8Array(createHash("sha256").update(`pusula-oturum:${s}`).digest()));
  if (process.env.NODE_ENV !== "production") return (cachedKey = new TextEncoder().encode("gelistirme-icin-gecici-anahtar-uretimde-kullanmayin"));
  const db = clean(process.env.DATABASE_URL);
  if (!warned) {
    warned = true;
    const names = Object.keys(process.env).filter((k) => /SESS?[İI]?ON.?SECRET|SECRET.?SESS/i.test(k) && k !== "SESSION_SECRET");
    console.warn(
      `[oturum] SESSION_SECRET ${s ? `${s.length} karakter (en az 16, önerilen 32+)` : "tanımlı değil"}; anahtar DATABASE_URL'den türetildi. ` +
        (names.length ? `Benzer adlı değişkenler: ${names.join(", ")}. ` : "") +
        "Vercel > Settings > Environment Variables'da Production için SESSION_SECRET ekleyin.",
    );
  }
  if (!db) throw new Error("SESSION_SECRET ve DATABASE_URL tanımlı değil; oturum anahtarı oluşturulamıyor");
  return (cachedKey = new Uint8Array(createHash("sha256").update(`pusula-oturum-db:${db}`).digest()));
}

export async function signSession(p: SessionPayload) {
  return new SignJWT(p)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (typeof payload.uid !== "string" || typeof payload.tid !== "string") return null;
    return { uid: payload.uid, tid: payload.tid };
  } catch {
    return null;
  }
}

export const RESET_HOURS = 24;
const RESET_AUD = "sifre-sifirlama";
/** Şifre özeti değişince bağlantı geçersiz olur; böylece ayrı tablo gerekmeden tek kullanımlıktır. */
export const passwordMark = (passwordHash: string) => createHash("sha256").update(passwordHash).digest("hex").slice(0, 32);

export async function signReset(uid: string, passwordHash: string) {
  return new SignJWT({ uid, pm: passwordMark(passwordHash) })
    .setProtectedHeader({ alg: "HS256" })
    .setAudience(RESET_AUD)
    .setIssuedAt()
    .setExpirationTime(`${RESET_HOURS}h`)
    .sign(secret());
}

export async function verifyReset(token: string): Promise<{ uid: string; pm: string } | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"], audience: RESET_AUD });
    if (typeof payload.uid !== "string" || typeof payload.pm !== "string") return null;
    return { uid: payload.uid, pm: payload.pm };
  } catch {
    return null;
  }
}
