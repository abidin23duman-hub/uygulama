import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/** postgres.js libpq'ya özgü channel_binding parametresini sunucuya gönderir ve Neon reddeder; Neon adreslerinde varsayılan olarak bulunur. */
function cleanUrl(raw: string) {
  try {
    const u = new URL(raw);
    u.searchParams.delete("channel_binding");
    return u.toString();
  } catch {
    return raw;
  }
}

const url = cleanUrl(process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/pusula");

const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };
const client = globalForDb.pg ?? postgres(url, { max: 10 });
if (process.env.NODE_ENV !== "production") globalForDb.pg = client;

export const db = drizzle(client, { schema });
export { schema };
