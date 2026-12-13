import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "pusula_oturum";
export const SESSION_DAYS = 7;

export type SessionPayload = { uid: string; tid: string };

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === "production") throw new Error(`SESSION_SECRET ${s ? `${s.length} karakter, ` : "tanımlı değil, "}en az 32 karakter olmalı (Vercel > Settings > Environment Variables)`);
    return new TextEncoder().encode("gelistirme-icin-gecici-anahtar-uretimde-kullanmayin");
  }
  return new TextEncoder().encode(s);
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
