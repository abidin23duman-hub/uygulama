import { createHash, randomBytes } from "node:crypto";

/** "psk_" ile başlayan, 43 karakterlik rastgele gövdeli bağlayıcı anahtarı üretir. */
export function newApiKey() {
  const key = "psk_" + randomBytes(32).toString("base64url");
  return { key, prefix: key.slice(0, 12), hash: hashKey(key) };
}

export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");
